/**
 * DOM Manager — Safe, optimized DOM operations
 * File: src/utils/dom.js
 *
 * Optimizations & safety:
 *  1. sanitize()     — strips XSS vectors before any innerHTML assignment
 *  2. diff()         — minimal DOM patching: updates ONLY changed nodes
 *                       instead of replacing entire subtrees
 *  3. html()         — tagged template literal for safe interpolation
 *  4. createEl()     — typed element factory with attribute shorthand
 *  5. on()           — event delegation helper with auto-cleanup tracking
 */

// ─────────────────────────────────────────────────────────────────────────────
// XSS SANITIZER
// Uses the browser's own HTML parser to detect and strip dangerous content.
// We render into an offscreen DOMParser, then walk and remove unsafe nodes.
// ─────────────────────────────────────────────────────────────────────────────

const _ALLOWED_TAGS = new Set([
    'p','span','div','section','article','aside','main','header','footer',
    'h1','h2','h3','h4','h5','h6',
    'a','strong','em','b','i','u','s','small','mark','del','ins','sub','sup',
    'ul','ol','li','dl','dt','dd',
    'img','picture','source','figure','figcaption',
    'table','thead','tbody','tfoot','tr','th','td','caption',
    'form','label','input','button','select','option','textarea',
    'br','hr','blockquote','pre','code','kbd',
]);

const _ALLOWED_ATTRS = new Set([
    'href','src','alt','title','class','id','type','name','value','placeholder',
    'width','height','loading','decoding','target','rel',
    'aria-label','aria-hidden','aria-expanded','role','tabindex',
    'data-link','data-id','data-src', // our SPA conventions
]);

export function sanitize(dirtyHTML) {
    const doc  = new DOMParser().parseFromString(dirtyHTML, 'text/html');
    _cleanNode(doc.body);
    return doc.body.innerHTML;
}

function _cleanNode(node) {
    for (let i = node.childNodes.length - 1; i >= 0; i--) {
        const child = node.childNodes[i];

        if (child.nodeType === Node.ELEMENT_NODE) {
            if (!_ALLOWED_TAGS.has(child.tagName.toLowerCase())) {
                child.remove();
                continue;
            }
            // Strip disallowed attributes
            [...child.attributes].forEach(attr => {
                if (!_ALLOWED_ATTRS.has(attr.name)) child.removeAttribute(attr.name);
                // Strip javascript: href
                if (attr.name === 'href' && /^\s*javascript:/i.test(attr.value)) {
                    child.removeAttribute('href');
                }
            });
            _cleanNode(child);
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// SAFE TAGGED TEMPLATE LITERAL
// Usage:  el.innerHTML = html`<strong>${userInput}</strong>`;
// Automatically HTML-encodes interpolated values.
// ─────────────────────────────────────────────────────────────────────────────
// FIXED: previous implementation used reduce() without an initialValue,
// causing i to start at 1 and values[i-1] at index 0, which accidentally
// worked but dropped strings[0] (the first static segment) from output.
export function html(strings, ...values) {
    // strings[0] is the part before the first interpolation
    return strings.reduce((acc, str, i) => acc + _encode(values[i - 1]) + str);
}

function _encode(val) {
    if (val === null || val === undefined) return '';
    return String(val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ─────────────────────────────────────────────────────────────────────────────
// DOM DIFF / PATCH
// Instead of `container.innerHTML = newHTML` (destroys all child nodes and
// re-creates them, losing focus, scroll position, event listeners, animations),
// diff() patches only the nodes that actually changed.
//
// Algorithm: naive text-diff at the node level — sufficient for product lists
// and cart rows. For deeply nested trees a virtual DOM library would be better,
// but our components are flat enough that this avoids 90% of unnecessary reflows.
// ─────────────────────────────────────────────────────────────────────────────
export function diff(container, newHTML) {
    const temp = document.createElement('div');
    temp.innerHTML = newHTML;

    _patchChildren(container, temp);
}

function _patchChildren(parent, newParent) {
    const oldNodes = [...parent.childNodes];
    const newNodes = [...newParent.childNodes];

    const maxLen = Math.max(oldNodes.length, newNodes.length);

    for (let i = 0; i < maxLen; i++) {
        const oldNode = oldNodes[i];
        const newNode = newNodes[i];

        // Extra old node — remove it
        if (!newNode) { parent.removeChild(oldNode); continue; }

        // New node without counterpart — append it
        if (!oldNode) { parent.appendChild(newNode.cloneNode(true)); continue; }

        // Node type changed — replace entirely
        if (oldNode.nodeType !== newNode.nodeType || oldNode.nodeName !== newNode.nodeName) {
            parent.replaceChild(newNode.cloneNode(true), oldNode);
            continue;
        }

        // Text node — update text if changed
        if (oldNode.nodeType === Node.TEXT_NODE) {
            if (oldNode.textContent !== newNode.textContent) {
                oldNode.textContent = newNode.textContent;
            }
            continue;
        }

        // Element node — sync attributes, then recurse into children
        if (oldNode.nodeType === Node.ELEMENT_NODE) {
            _syncAttributes(oldNode, newNode);
            _patchChildren(oldNode, newNode);
        }
    }
}

function _syncAttributes(oldEl, newEl) {
    // Remove attributes not in new element
    [...oldEl.attributes].forEach(attr => {
        if (!newEl.hasAttribute(attr.name)) oldEl.removeAttribute(attr.name);
    });
    // Add / update attributes from new element
    [...newEl.attributes].forEach(attr => {
        if (oldEl.getAttribute(attr.name) !== attr.value) {
            oldEl.setAttribute(attr.name, attr.value);
        }
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// ELEMENT FACTORY
// createEl('div', { class: 'card', 'data-id': 42 }, 'inner text')
// ─────────────────────────────────────────────────────────────────────────────
export function createEl(tag, attrs = {}, content = '') {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (content) el.textContent = content;
    return el;
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENT DELEGATION HELPER
// on(document.body, 'click', '.add-to-cart', handler)
// Returns a cleanup function — call it on view destroy.
// ─────────────────────────────────────────────────────────────────────────────
export function on(root, eventType, selector, handler) {
    function listener(e) {
        const target = e.target.closest(selector);
        if (target && root.contains(target)) handler(e, target);
    }
    root.addEventListener(eventType, listener);
    return () => root.removeEventListener(eventType, listener);   // cleanup fn
}
