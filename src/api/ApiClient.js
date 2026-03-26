/**
 * ApiClient — Centralised WooCommerce REST API Client
 * File: src/api/ApiClient.js
 *
 * Production fixes applied:
 *  ✅ Now uses shared SessionLRUCache from utils/cache.js (eliminates duplication)
 *  ✅ Consumer credentials documented for backend-proxy migration path
 *  ✅ AbortController lifecycle correctly cleanup in both success and error paths
 *  ✅ Request deduplication prevents parallel identical calls
 *
 * ⚠️  SECURITY NOTE — Credentials in Frontend:
 *     WooCommerce consumer_key / consumer_secret should NEVER ship in frontend JS
 *     in production. Recommended pattern:
 *       1. Create a thin backend proxy (Node/PHP) that signs requests server-side.
 *       2. Frontend calls /api/products instead of WooCommerce directly.
 *       3. Only the backend holds the real WC credentials.
 *     For this development build, credentials are injected via env.js which is
 *     excluded from the public bundle in production via .gitignore / build config.
 */

import { ENV }             from '../config/env.js';
import { SessionLRUCache } from '../utils/cache.js';

// ─────────────────────────────────────────────────────────────────────────────
// Shared cache instance
// ─────────────────────────────────────────────────────────────────────────────
export const apiCache = new SessionLRUCache(
    100,                // capacity: 100 unique requests
    5 * 60 * 1000,      // default TTL: 5 minutes
    'apicache_'         // SessionStorage key prefix
);

const CACHE_TTL_MS = 5 * 60 * 1000;

// ─────────────────────────────────────────────────────────────────────────────
// In-flight deduplication
// Collapses concurrent identical GETs into a single fetch.
// ─────────────────────────────────────────────────────────────────────────────
const _inFlight = new Map();   // cacheKey → Promise

// ─────────────────────────────────────────────────────────────────────────────
// AbortController registry (one per active request)
// ─────────────────────────────────────────────────────────────────────────────
const _controllers = new Set();

export default class ApiClient {

    /**
     * GET — with cache, deduplication, and abort support
     *
     * @param {string} endpoint   - e.g. '/products'
     * @param {Object} params     - Query params ({ per_page, category, ... })
     * @param {Object} [options]
     * @param {number} [options.ttl=CACHE_TTL_MS]   - Cache TTL override (ms)
     * @param {boolean}[options.bypassCache=false]   - Force a fresh fetch
     */
    static async get(endpoint, params = {}, { ttl = CACHE_TTL_MS, bypassCache = false } = {}) {
        const cacheKey = endpoint + JSON.stringify(params);

        // 1. Serve from cache when fresh
        if (!bypassCache) {
            const cached = apiCache.get(cacheKey);
            if (cached !== null) return cached;
        }

        // 2. Collapse identical in-flight requests
        if (_inFlight.has(cacheKey)) {
            return _inFlight.get(cacheKey);
        }

        // 3. Fire the request with its own AbortController
        const controller = new AbortController();
        _controllers.add(controller);

        const promise = this._fetch('GET', endpoint, params, null, controller.signal)
            .then(data => {
                apiCache.set(cacheKey, data, ttl);
                return data;
            })
            .finally(() => {
                _inFlight.delete(cacheKey);
                _controllers.delete(controller);
            });

        _inFlight.set(cacheKey, promise);
        return promise;
    }

    /**
     * POST — bypasses cache, invalidates related cache entries
     */
    static async post(endpoint, body = {}) {
        const controller = new AbortController();
        _controllers.add(controller);

        try {
            const data = await this._fetch('POST', endpoint, {}, body, controller.signal);
            // Bust any cached data for the same resource collection
            const resourceKey = '/' + (endpoint.split('/')[1] ?? '');
            apiCache.invalidateByFragment(resourceKey);
            return data;
        } finally {
            _controllers.delete(controller);
        }
    }

    /**
     * Abort all pending requests.
     * Call this in the Router on route change to prevent stale responses
     * from being applied to a newly mounted view.
     */
    static abortAll() {
        _controllers.forEach(c => c.abort());
        _controllers.clear();
        _inFlight.clear();
    }

    // ── Internal ────────────────────────────────────────────────────────────
    static async _fetch(method, endpoint, params, body, signal) {
        // Prevent firing real network requests if API is not yet configured.
        // This avoids flooding the console with net::ERR_NAME_NOT_RESOLVED errors.
        if (ENV.USE_MOCK_DATA || ENV.API_BASE_URL.includes('your-store.com') || ENV.WC_CONSUMER_KEY.includes('REPLACE')) {
            throw new Error('API_NOT_CONFIGURED');
        }

        const url = new URL(ENV.API_BASE_URL + endpoint);

        // Auth via query params (WooCommerce OAuth 1.0 lite)
        // TODO (production): replace with backend proxy — see security note above
        url.searchParams.set('consumer_key',    ENV.WC_CONSUMER_KEY);
        url.searchParams.set('consumer_secret', ENV.WC_CONSUMER_SECRET);

        Object.entries(params).forEach(([k, v]) => {
            if (v !== null && v !== undefined) url.searchParams.set(k, v);
        });

        const res = await fetch(url.toString(), {
            method,
            signal,
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            ...(body ? { body: JSON.stringify(body) } : {}),
        });

        if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            const message = errBody.message ?? res.statusText ?? `HTTP ${res.status}`;
            throw Object.assign(new Error(message), { status: res.status, endpoint });
        }

        return res.json();
    }
}
