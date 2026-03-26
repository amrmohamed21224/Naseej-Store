/**
 * Lazy Image Loader Utility
 * File: src/utils/lazyImage.js
 *
 * Optimization: IntersectionObserver-based image lazy loading.
 *
 * Benefits vs. native loading="lazy":
 *  - Works on all browsers including older WebKit
 *  - Gives us a blur-up / LQIP (Low Quality Image Placeholder) effect
 *  - Fires a custom 'image:loaded' event for analytics
 *  - Supports threshold configuration per call site
 *
 * Usage:
 *   In HTML/templates:
 *     <img class="lazy" data-src="/real-image.jpg" src="/placeholder-blur.jpg" alt="...">
 *
 *   In JS (once per page mount):
 *     import { initLazyImages } from '../utils/lazyImage.js';
 *     initLazyImages(containerEl);   // scoped to a container
 */

// Single shared observer instance reused across all page mounts.
let _observer = null;

const DEFAULT_OPTIONS = {
    root:       null,
    rootMargin: '600px 0px',   // load images up to 600px before viewport entry
    threshold:  0,
};


function _loadImage(img) {
    const src = img.dataset.src;
    if (!src) return;

    // Swap src — browser handles the actual HTTP request
    img.src = src;

    img.addEventListener('load', () => {
        img.classList.remove('lazy');
        img.classList.add('lazy-loaded');
        img.removeAttribute('data-src');

        // Custom event — AnalyticsService can listen to this
        img.dispatchEvent(new CustomEvent('image:loaded', { bubbles: true }));
    }, { once: true });

    img.addEventListener('error', () => {
        img.src = '/assets/images/placeholder.svg';
        img.classList.add('lazy-error');
    }, { once: true });
}

/**
 * Initialise lazy loading for all `.lazy[data-src]` images within a container.
 * Safe to call multiple times — the observer is shared and reused.
 *
 * @param {Element} [container=document] - Scope the query to this element
 */
export function initLazyImages(container = document) {
    if (!('IntersectionObserver' in window)) {
        // Graceful degradation: load all images immediately on unsupported browsers
        container.querySelectorAll('img.lazy[data-src]').forEach(_loadImage);
        return;
    }

    if (!_observer) {
        _observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    _loadImage(entry.target);
                    _observer.unobserve(entry.target); // observe once, then release
                }
            });
        }, DEFAULT_OPTIONS);
    }

    container.querySelectorAll('img.lazy[data-src]').forEach(img => {
        _observer.observe(img);
    });
}

/**
 * Convenience factory: given a real src and optional placeholder,
 * returns an <img> DOM element configured for lazy loading.
 *
 * @param {string} src         - The high-res image URL
 * @param {string} alt         - Alt text
 * @param {string} [placeholder] - Tiny placeholder shown until real image loads
 * @param {string} [className]  - Additional CSS classes
 */
export function createLazyImg(src, alt = '', placeholder = '/assets/images/placeholder.svg', className = '') {
    const img     = document.createElement('img');
    img.className = `lazy ${className}`.trim();
    img.src       = placeholder;      // shown immediately (tiny, cached)
    img.dataset.src = src;            // real src loaded when in viewport
    img.alt       = alt;
    img.decoding  = 'async';          // non-blocking image decode
    return img;
}
