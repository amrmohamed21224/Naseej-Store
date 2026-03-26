/**
 * Performance Utilities
 * File: src/utils/performance.js
 *
 * Exports:
 *   debounce    — delay execution until calls stop arriving (search inputs)
 *   throttle    — limit execution rate (scroll handlers, resize)
 *   memoize     — cache pure function results (size calculation, price formatting)
 *   batchDOM    — queue DOM mutations and flush in the next animation frame
 *   idle        — run non-critical work during browser idle time
 */

// ─────────────────────────────────────────────────────────────────────────────
// DEBOUNCE
// Use for: search input, address autocomplete, window resize handlers
//
// How it works: resets a timer on every call; the callback runs only ONCE
// after `wait` ms of silence.
// ─────────────────────────────────────────────────────────────────────────────
export function debounce(fn, wait = 300) {
    let timer;
    function debounced(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), wait);
    }
    // cancel() allows callers to prevent a pending call on destroy()
    debounced.cancel = () => clearTimeout(timer);
    return debounced;
}

// ─────────────────────────────────────────────────────────────────────────────
// THROTTLE
// Use for: scroll-based social proof, InfiniteScroll triggers, mousemove
//
// How it works: allows the callback to run at most once per `limit` ms.
// ─────────────────────────────────────────────────────────────────────────────
export function throttle(fn, limit = 200) {
    let lastCall = 0;
    return function throttled(...args) {
        const now = Date.now();
        if (now - lastCall >= limit) {
            lastCall = now;
            fn.apply(this, args);
        }
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// MEMOIZE
// Use for: pure utility functions called repeatedly with the same args
// e.g., formatPrice(1234.5) called by 20 product cards on a single render.
//
// Cache is a simple Map — grows unboundedly (fine for short-lived page scopes).
// For long-lived caches, pair with a max-size LRU eviction policy.
// ─────────────────────────────────────────────────────────────────────────────
export function memoize(fn) {
    const cache = new Map();
    return function memoized(...args) {
        const key = JSON.stringify(args);
        if (cache.has(key)) return cache.get(key);
        const result = fn.apply(this, args);
        cache.set(key, result);
        return result;
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// BATCH DOM UPDATES (requestAnimationFrame queue)
// Use for: updating multiple DOM nodes in one go without layout thrashing.
//
// Problem it solves: reading and writing the DOM alternately (e.g. in a loop)
// forces the browser to recalculate layout on every iteration ("layout thrashing").
//
// How it works:
//   1. Collect all pending write functions
//   2. Flush them together in a single rAF callback
//   → Browser performs one reflow instead of N
//
// Usage:
//   import { batchDOM } from '../utils/performance.js';
//   batchDOM(() => el.style.height = computedHeight + 'px');
//   batchDOM(() => badge.textContent = newCount);
//   // Both mutations flushed together in the next animation frame
// ─────────────────────────────────────────────────────────────────────────────
const _domQueue   = [];
let   _rafPending = false;

export function batchDOM(writeFn) {
    _domQueue.push(writeFn);

    if (!_rafPending) {
        _rafPending = true;
        requestAnimationFrame(() => {
            // Drain the queue
            const fns = _domQueue.splice(0);
            fns.forEach(fn => { try { fn(); } catch (e) { console.error('[batchDOM]', e); } });
            _rafPending = false;
        });
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// IDLE CALLBACK (non-critical work deferral)
// Use for: analytics tracking, social proof engine init, chatbot preload,
//          prefetching next likely page.
//
// Falls back to setTimeout(fn, 1) on browsers without requestIdleCallback.
// ─────────────────────────────────────────────────────────────────────────────
export function idle(fn, timeout = 2000) {
    if ('requestIdleCallback' in window) {
        requestIdleCallback(fn, { timeout });
    } else {
        // FIXED: use the timeout param, not hardcoded 1ms
        // On Safari (no rIC), this ensures critical-path idle work
        // still waits approximately the same time as on Chrome.
        setTimeout(fn, timeout);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE PREFETCH
// Use for: prefetching a page module when user hovers a nav link.
// Calls the dynamic import silently so the module is in the module map
// before the user navigates.
// ─────────────────────────────────────────────────────────────────────────────
const _prefetched = new Set();

export function prefetchPage(importFn) {
    const key = importFn.toString();
    if (_prefetched.has(key)) return;
    _prefetched.add(key);

    idle(() => {
        importFn().catch(() => { /* silent — prefetch failure is non-critical */ });
    });
}
