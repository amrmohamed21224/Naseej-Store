/**
 * Search Dropdown — Real-time suggestion UI component
 * File: src/features/search/SearchDropdown.js
 *
 * Responsibilities:
 *   - Mount to a specific input element
 *   - Show live suggestions while user types (debounced)
 *   - Show recent searches when input is focused but empty
 *   - Highlight matched text using SearchService.highlightSegments()
 *   - Full keyboard navigation (↑ ↓ Enter Escape)
 *   - Emit events: 'select' (product clicked) and 'search' (Enter / full search)
 *   - Clean self-contained CSS injected once
 *
 * DOES NOT:
 *   - Call any API directly
 *   - Navigate or modify global state
 */

import { SearchService, SearchQuery } from './SearchService.js';
import { debounce }                   from '../../utils/performance.js';
import { createLazyImg }              from '../../utils/lazyImage.js';

// ─────────────────────────────────────────────────────────────────────────────
// CSS — injected once per page, never duplicated
// ─────────────────────────────────────────────────────────────────────────────
const CSS_ID = 'sdd-css';
const CSS = `
.sdd-wrapper {
    position: relative;
    z-index: 600;
}

.sdd-dropdown {
    position: absolute;
    top: calc(100% + 6px);
    inset-inline-start: 0;
    width: max(340px, 100%);
    background: var(--clr-surface, #fff);
    border: 1.5px solid var(--clr-border, #e5e5e5);
    border-radius: 16px;
    box-shadow: 0 20px 48px rgba(0,0,0,.14), 0 4px 12px rgba(0,0,0,.06);
    overflow: hidden;
    max-height: 480px;
    display: flex;
    flex-direction: column;
    transform-origin: top center;
    animation: sdd-appear .2s cubic-bezier(.16,1,.3,1) both;
    z-index: 601;
}
[data-theme="dark"] .sdd-dropdown {
    background: var(--clr-surface, #18181b);
    box-shadow: 0 20px 48px rgba(0,0,0,.5), 0 4px 12px rgba(0,0,0,.25);
}
@keyframes sdd-appear {
    from { opacity: 0; transform: scaleY(.92) translateY(-6px); }
    to   { opacity: 1; transform: scaleY(1)   translateY(0);    }
}

.sdd-section-title {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .08em;
    color: var(--clr-text-muted, #a1a1aa);
    padding: .7rem 1rem .3rem;
}

.sdd-results {
    overflow-y: auto;
    flex: 1;
    scrollbar-width: thin;
}

/* Each result row */
.sdd-item {
    display: flex;
    align-items: center;
    gap: .75rem;
    padding: .6rem 1rem;
    cursor: pointer;
    transition: background .12s ease;
    user-select: none;
    -webkit-user-select: none;
    border-radius: 0;
    border: none;
    background: transparent;
    width: 100%;
    text-align: inherit;
    font-family: inherit;
    color: inherit;
}
.sdd-item:hover,
.sdd-item.focused {
    background: var(--clr-surface-2, #f5f5f5);
}
[data-theme="dark"] .sdd-item:hover,
[data-theme="dark"] .sdd-item.focused {
    background: var(--clr-surface-2, #27272a);
}

.sdd-item-img {
    width: 44px;
    min-width: 44px;
    height: 56px;
    object-fit: cover;
    border-radius: 8px;
    background: var(--clr-surface-2, #f5f5f5);
}

.sdd-item-body   { flex: 1; min-width: 0; }
.sdd-item-name   { font-size: .82rem; font-weight: 600; line-height: 1.3; color: var(--clr-text-main, #171717); }
.sdd-item-cats   { font-size: .72rem; color: var(--clr-text-muted, #a1a1aa); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sdd-item-price  { font-size: .8rem; font-weight: 800; font-family: 'Outfit', sans-serif; color: var(--clr-accent, #6366f1); white-space: nowrap; }
.sdd-price-sale  { color: #ef4444; }

/* Highlighted text match */
mark.sdd-mark {
    background: rgba(99,102,241,.18);
    color: var(--clr-accent, #6366f1);
    font-weight: 700;
    border-radius: 2px;
    padding: 0 1px;
}
[data-theme="dark"] mark.sdd-mark { background: rgba(129,140,248,.2); }

/* Recent / chip row */
.sdd-chips {
    display: flex;
    flex-wrap: wrap;
    gap: .4rem;
    padding: .5rem 1rem .8rem;
}
.sdd-chip {
    display: flex;
    align-items: center;
    gap: .3rem;
    background: var(--clr-surface-2, #f5f5f5);
    border: 1px solid var(--clr-border, #e5e5e5);
    border-radius: 999px;
    padding: .25rem .75rem;
    font-size: .75rem;
    font-weight: 600;
    cursor: pointer;
    transition: background .12s ease, border-color .12s ease;
    color: var(--clr-text-main, #171717);
}
.sdd-chip:hover { background: var(--clr-accent, #6366f1); border-color: transparent; color: #fff; }
.sdd-chip-del   { font-size: .9rem; opacity: .5; margin-inline-start: .15rem; }
.sdd-chip-del:hover { opacity: 1; }

/* Footer bar — "see all X results" */
.sdd-footer {
    padding: .6rem 1rem;
    border-top: 1px solid var(--clr-border, #e5e5e5);
    display: flex;
    justify-content: center;
}
.sdd-see-all {
    font-size: .8rem;
    font-weight: 700;
    color: var(--clr-accent, #6366f1);
    background: none;
    border: none;
    cursor: pointer;
    font-family: inherit;
    padding: .2rem .5rem;
    border-radius: 6px;
    transition: background .12s ease;
}
.sdd-see-all:hover { background: rgba(99,102,241,.08); }

/* Loading state */
.sdd-skeleton-row {
    display: flex;
    gap: .75rem;
    padding: .6rem 1rem;
    align-items: center;
}
.sdd-skeleton-img {
    width: 44px; min-width: 44px;
    height: 56px;
    border-radius: 8px;
    background: var(--gradient-skeleton, #e5e5e5);
    background-size: 200% 100%;
    animation: shimmer 1.4s ease-in-out infinite;
}
.sdd-skeleton-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: .4rem;
}
.sdd-skeleton-line {
    height: .75rem;
    border-radius: 999px;
    background: var(--gradient-skeleton, #e5e5e5);
    background-size: 200% 100%;
    animation: shimmer 1.4s ease-in-out infinite;
}
@keyframes shimmer {
    0%   { background-position: -200% center; }
    100% { background-position:  200% center; }
}

/* Empty / error state */
.sdd-empty {
    padding: 2rem 1rem;
    text-align: center;
    color: var(--clr-text-muted, #a1a1aa);
    font-size: .85rem;
}
.sdd-empty-icon { font-size: 2rem; margin-bottom: .5rem; }
`;

export default class SearchDropdown {
    /**
     * @param {Object}   options
     * @param {Element}  options.inputEl      - The search <input> to attach to
     * @param {Function} options.onSelect      - (SearchResult) => void called when user clicks a result
     * @param {Function} options.onSearch      - (query: string) => void called on Enter / "see all"
     * @param {number}   [options.debounceMs]  - Debounce delay (default 280ms)
     * @param {number}   [options.maxResults]  - Max shown in dropdown (default 6)
     */
    constructor({ inputEl, onSelect, onSearch, debounceMs = 280, maxResults = 6 }) {
        this._input      = inputEl;
        this._onSelect   = onSelect   ?? (() => {});
        this._onSearch   = onSearch   ?? (() => {});
        this._maxResults = maxResults;

        this._dropdownEl  = null;
        this._wrapperEl   = null;
        this._results     = [];
        this._focusIndex  = -1;         // keyboard navigation cursor
        this._isOpen      = false;
        this._cleanupFns  = [];

        // FIXED: _fetchSuggestions.cancel() prevents post-destroy async calls
        this._fetchSuggestions = debounce(
            (q) => this._loadSuggestions(q),
            debounceMs
        );
    }

    // ── Lifecycle ──────────────────────────────────────────────────────────────────
    mount() {
        this._injectCSS();
        this._wrapInput();
        this._attachListeners();
    }

    destroy() {
        // Cancel any pending debounced call to prevent async updates post-unmount
        this._fetchSuggestions.cancel?.();
        this._close();
        this._cleanupFns.forEach(fn => fn());
        this._cleanupFns = [];
        // Unwrap the input (restore original DOM position if needed)
        if (this._wrapperEl && this._wrapperEl.parentNode) {
            this._wrapperEl.parentNode.insertBefore(this._input, this._wrapperEl);
            this._wrapperEl.remove();
        }
    }

    // ── Setup ─────────────────────────────────────────────────────────────────
    _injectCSS() {
        if (document.getElementById(CSS_ID)) return;
        const style = document.createElement('style');
        style.id          = CSS_ID;
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    _wrapInput() {
        // Wrap the input in a relative-positioned container so we can absolutely
        // position the dropdown without affecting the surrounding layout.
        const wrapper = document.createElement('div');
        wrapper.className = 'sdd-wrapper';
        this._input.parentNode.insertBefore(wrapper, this._input);
        wrapper.appendChild(this._input);
        this._wrapperEl = wrapper;
    }

    _attachListeners() {
        const onInput = (e) => {
            const q = e.target.value.trim();
            if (q.length < 2) {
                this._showRecents();
            } else {
                this._showLoading();
                this._fetchSuggestions(q);  // debounced
            }
        };

        const onFocus = () => {
            const q = this._input.value.trim();
            if (q.length >= 2) {
                this._loadSuggestions(q);
            } else {
                this._showRecents();
            }
        };

        const onKeydown = (e) => this._handleKeydown(e);

        // Close on click outside
        const onDocClick = (e) => {
            if (!this._wrapperEl?.contains(e.target)) this._close();
        };

        this._input.addEventListener('input',   onInput);
        this._input.addEventListener('focus',   onFocus);
        this._input.addEventListener('keydown', onKeydown);
        document.addEventListener('click',      onDocClick);

        this._cleanupFns.push(
            () => this._input.removeEventListener('input',   onInput),
            () => this._input.removeEventListener('focus',   onFocus),
            () => this._input.removeEventListener('keydown', onKeydown),
            () => document.removeEventListener('click',      onDocClick),
        );
    }

    // ── Keyboard Navigation ───────────────────────────────────────────────────
    _handleKeydown(e) {
        if (!this._isOpen) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                this._focusItem(this._focusIndex + 1);
                break;

            case 'ArrowUp':
                e.preventDefault();
                this._focusItem(this._focusIndex - 1);
                break;

            case 'Enter':
                e.preventDefault();
                if (this._focusIndex >= 0 && this._results[this._focusIndex]) {
                    this._selectResult(this._results[this._focusIndex]);
                } else {
                    this._triggerFullSearch();
                }
                break;

            case 'Escape':
                this._close();
                this._input.blur();
                break;
        }
    }

    _focusItem(newIndex) {
        const items = this._dropdownEl?.querySelectorAll('.sdd-item') ?? [];
        if (items.length === 0) return;

        const clamped = Math.max(-1, Math.min(newIndex, items.length - 1));

        items.forEach((el, i) => el.classList.toggle('focused', i === clamped));
        this._focusIndex = clamped;

        // Sync input value with focused item's name for accessibility
        if (clamped >= 0 && this._results[clamped]) {
            this._input.value = this._results[clamped].name;
        }
    }

    // ── Data Loading ──────────────────────────────────────────────────────────
    async _loadSuggestions(query) {
        try {
            const results = await SearchService.getSuggestions(query);
            this._results = results;

            if (results.length === 0) {
                this._showEmpty(query);
            } else {
                this._renderResults(results, query);
            }
        } catch (err) {
            if (err.name !== 'AbortError') this._showEmpty(query, true);
        }
    }

    // ── Rendering ─────────────────────────────────────────────────────────────
    _open() {
        if (this._isOpen) return;
        this._isOpen     = true;
        this._focusIndex = -1;

        if (!this._dropdownEl) {
            this._dropdownEl = document.createElement('div');
            this._dropdownEl.className = 'sdd-dropdown';
            this._dropdownEl.setAttribute('role', 'listbox');
            this._wrapperEl.appendChild(this._dropdownEl);
        }
    }

    _close() {
        this._isOpen = false;
        this._dropdownEl?.remove();
        this._dropdownEl = null;
        this._results    = [];
        this._focusIndex = -1;
    }

    _showLoading() {
        this._open();
        this._dropdownEl.innerHTML = [1,2,3].map(() => `
            <div class="sdd-skeleton-row">
                <div class="sdd-skeleton-img"></div>
                <div class="sdd-skeleton-text">
                    <div class="sdd-skeleton-line" style="width:70%"></div>
                    <div class="sdd-skeleton-line" style="width:45%"></div>
                </div>
            </div>
        `).join('');
    }

    _renderResults(results, query) {
        this._open();
        const limited = results.slice(0, this._maxResults);
        this._results  = limited;

        const frag = document.createDocumentFragment();

        // Section title
        const title = document.createElement('div');
        title.className   = 'sdd-section-title';
        title.textContent = `نتائج البحث عن "${query}"`;
        frag.appendChild(title);

        // Result list
        const list = document.createElement('div');
        list.className = 'sdd-results';
        list.setAttribute('role', 'listbox');

        limited.forEach((result, i) => {
            list.appendChild(this._buildResultItem(result, query, i));
        });

        frag.appendChild(list);

        // Footer — "see all results"
        if (results.length > 0) {
            const footer = document.createElement('div');
            footer.className = 'sdd-footer';

            const seeAll = document.createElement('button');
            seeAll.className   = 'sdd-see-all';
            seeAll.textContent = `عرض كل النتائج (${results.length}+)`;
            seeAll.addEventListener('click', () => this._triggerFullSearch());
            footer.appendChild(seeAll);
            frag.appendChild(footer);
        }

        this._dropdownEl.innerHTML = '';
        this._dropdownEl.appendChild(frag);
    }

    _buildResultItem(result, query, index) {
        const item = document.createElement('button');
        item.className = 'sdd-item';
        item.setAttribute('role', 'option');
        item.dataset.index = index;

        // ── Lazy image ────────────────────────────────────────────────
        const img = createLazyImg(result.image, result.name, '/assets/images/placeholder.svg', 'sdd-item-img');
        img.classList.remove('lazy');   // show immediately in dropdown (small + nearby)
        img.src = result.image;

        // ── Name with highlighted match ───────────────────────────────
        const segments  = SearchService.highlightSegments(result.name, query);
        const nameEl    = document.createElement('div');
        nameEl.className = 'sdd-item-name';
        segments.forEach(seg => {
            if (seg.highlight) {
                const mark = document.createElement('mark');
                mark.className   = 'sdd-mark';
                mark.textContent = seg.text;
                nameEl.appendChild(mark);
            } else {
                nameEl.appendChild(document.createTextNode(seg.text));
            }
        });

        // ── Categories ────────────────────────────────────────────────
        const catsEl = document.createElement('div');
        catsEl.className   = 'sdd-item-cats';
        catsEl.textContent = result.categories.map(c => c.name).join(' • ');

        // ── Price ─────────────────────────────────────────────────────
        const priceEl = document.createElement('div');
        priceEl.className = `sdd-item-price${result.onSale ? ' sdd-price-sale' : ''}`;
        priceEl.textContent = `${result.salePrice ?? result.price} ج.م`;

        const body = document.createElement('div');
        body.className = 'sdd-item-body';
        body.appendChild(nameEl);
        body.appendChild(catsEl);

        item.appendChild(img);
        item.appendChild(body);
        item.appendChild(priceEl);

        item.addEventListener('click', () => this._selectResult(result));
        item.addEventListener('mousemove', () => {
            this._results.forEach((_, i) => {
                this._dropdownEl.querySelectorAll('.sdd-item')[i]?.classList.toggle('focused', i === index);
            });
            this._focusIndex = index;
        });

        return item;
    }

    _showRecents() {
        const recents = SearchService.getRecentSearches();
        if (recents.length === 0) { this._close(); return; }

        this._open();
        this._results = [];

        const frag = document.createDocumentFragment();

        const title = document.createElement('div');
        title.className   = 'sdd-section-title';
        title.textContent = '🕐 بحثت مؤخراً';
        frag.appendChild(title);

        const chips = document.createElement('div');
        chips.className = 'sdd-chips';

        recents.forEach(term => {
            const chip = document.createElement('button');
            chip.className = 'sdd-chip';
            chip.innerHTML = `${term} <span class="sdd-chip-del">×</span>`;

            chip.addEventListener('click', (e) => {
                if (e.target.classList.contains('sdd-chip-del')) {
                    e.stopPropagation();
                    SearchService.removeRecentSearch(term);
                    chip.remove();
                } else {
                    this._input.value = term;
                    this._triggerFullSearch();
                }
            });

            chips.appendChild(chip);
        });

        frag.appendChild(chips);
        this._dropdownEl.innerHTML = '';
        this._dropdownEl.appendChild(frag);
    }

    _showEmpty(query, isError = false) {
        this._open();
        this._dropdownEl.innerHTML = '';

        const wrapper  = document.createElement('div');
        wrapper.className = 'sdd-empty';

        const icon = document.createElement('div');
        icon.className   = 'sdd-empty-icon';
        icon.textContent = isError ? '⚠️' : '🔍';

        const msg = document.createElement('p');
        if (isError) {
            msg.textContent = 'تعذّر تحميل النتائج. تحقق من اتصالك.';
        } else {
            // FIXED: use DOM API — never concatenate user input into innerHTML
            msg.append('لا توجد نتائج لـ "');
            const strong = document.createElement('strong');
            strong.textContent = query;   // safe: textContent auto-encodes
            msg.appendChild(strong);
            msg.append('"');
        }

        wrapper.appendChild(icon);
        wrapper.appendChild(msg);
        this._dropdownEl.appendChild(wrapper);
    }

    // ── Actions ───────────────────────────────────────────────────────────────
    _selectResult(result) {
        this._input.value = result.name;
        this._close();
        this._onSelect(result);
    }

    _triggerFullSearch() {
        const query = this._input.value.trim();
        if (!query) return;
        this._close();
        this._onSearch(query);
    }
}
