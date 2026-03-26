/**
 * Search Module — Debounced with result caching
 * File: src/utils/search.js
 *
 * Optimization: input debounce (300ms) + result cache prevents flooding
 * the WooCommerce API while the user is still typing.
 *
 * Usage:
 *   import { createSearch } from '../utils/search.js';
 *
 *   const search = createSearch({
 *     inputEl:   document.getElementById('search-input'),
 *     onResults: (products) => renderCards(products),
 *     onLoading: (bool)     => toggleSpinner(bool),
 *     onEmpty:   ()         => showEmptyState(),
 *     onError:   (err)      => showError(err.message),
 *   });
 *
 *   // When navigating away:
 *   search.destroy();
 */

import ApiClient from '../api/ApiClient.js';
import ProductService from '../services/product.service.js';
import { debounce } from './performance.js';

const MIN_QUERY_LENGTH = 2;   // don't search for single characters
const DEBOUNCE_WAIT_MS = 300; // ms to wait after last keystroke

// ─────────────────────────────────────────────────────────────────────────────
// In-session result cache (per query string)
// Distinct from ApiClient's cache — this is at the search-experience level,
// so navigating back to a previous query re-shows results instantly.
// ─────────────────────────────────────────────────────────────────────────────
const _searchCache = new Map();  // query → products[]

export function createSearch({ inputEl, onResults, onLoading, onEmpty, onError }) {
    if (!inputEl) throw new Error('[Search] inputEl is required');

    let _lastQuery    = '';
    let _currentCtrl  = null;   // AbortController for the active search fetch

    // ── Debounced handler ────────────────────────────────────────────────────
    const _handleInput = debounce(async (event) => {
        const query = event.target.value.trim().toLowerCase();

        // Skip identical queries (e.g. user typed then deleted a space)
        if (query === _lastQuery) return;
        _lastQuery = query;

        // Clear results for very short queries
        if (query.length < MIN_QUERY_LENGTH) {
            onEmpty?.();
            return;
        }

        // 1. Serve from cache instantly
        if (_searchCache.has(query)) {
            const cached = _searchCache.get(query);
            cached.length ? onResults?.(cached) : onEmpty?.();
            return;
        }

        // 2. Abort any in-progress search for a previous query
        _currentCtrl?.abort();
        _currentCtrl = new AbortController();

        onLoading?.(true);

        try {
            // ProductService.getProducts uses ApiClient which adds its own
            // caching layer — this will hit API only if not in ApiClient cache.
            const products = await ProductService.getProducts({
                search:   query,
                per_page: 12,
            });

            // Store in search-level cache for instant back-navigation
            _searchCache.set(query, products);

            if (products.length > 0) {
                onResults?.(products);
            } else {
                onEmpty?.();
            }
        } catch (err) {
            if (err.name === 'AbortError') return; // user typed again — silent
            console.error('[Search]', err);
            onError?.(err);
        } finally {
            onLoading?.(false);
            _currentCtrl = null;
        }
    }, DEBOUNCE_WAIT_MS);

    // ── Attach listener ──────────────────────────────────────────────────────
    inputEl.addEventListener('input', _handleInput);

    // ── Handle Enter key (immediate on command) ──────────────────────────────
    inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            _handleInput({ target: inputEl });
        }
    });

    // ── Public API ───────────────────────────────────────────────────────────
    return {
        /** Clear the session search cache (useful after checkout) */
        clearCache: () => _searchCache.clear(),

        /** Programmatically trigger a search */
        search: (query) => {
            inputEl.value = query;
            _handleInput({ target: inputEl });
        },

        /** Remove all event listeners — call on route destroy */
        destroy: () => {
            inputEl.removeEventListener('input', _handleInput);
            _currentCtrl?.abort();
        },
    };
}
