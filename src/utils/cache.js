/**
 * Shared LRU Cache — single implementation for all services
 * File: src/utils/cache.js
 *
 * Replaces the three separate identical LRU implementations in:
 *   - ApiClient.js (ApiCache — no eviction, memory only)
 *   - SearchService.js (LRUCache)
 *   - RecommendationService.js (LRUCache)
 *
 * Design:
 *   - Map insertion-order gives us LRU for free:
 *     on access, delete + re-insert = move to end (most-recently-used)
 *     on overflow, delete first entry (least-recently-used)
 *   - Per-entry TTL: stale entries are evicted lazily on next access
 *   - Optional two-level mode: memory + SessionStorage (used by ApiClient)
 */
export class LRUCache {
    /**
     * @param {number} capacity - Max entries before LRU eviction
     * @param {number} ttlMs    - Time-to-live per entry (ms)
     */
    constructor(capacity = 50, ttlMs = 5 * 60 * 1000) {
        this._capacity = capacity;
        this._ttl      = ttlMs;
        this._store    = new Map();   // key → { value, expiresAt }
    }

    /** @returns {*|null} Cached value, or null if missing/expired */
    get(key) {
        if (!this._store.has(key)) return null;

        const entry = this._store.get(key);
        if (Date.now() > entry.expiresAt) {
            this._store.delete(key);
            return null;
        }

        // Move to end (mark as most-recently-used)
        this._store.delete(key);
        this._store.set(key, entry);
        return entry.value;
    }

    /** Store a value with the configured TTL */
    set(key, value, ttl = this._ttl) {
        if (this._store.has(key)) this._store.delete(key);

        // Evict least-recently-used entry when at capacity
        if (this._store.size >= this._capacity) {
            this._store.delete(this._store.keys().next().value);
        }

        this._store.set(key, { value, expiresAt: Date.now() + ttl });
    }

    has(key)  { return this.get(key) !== null; }
    delete(key) { this._store.delete(key); }
    clear()   { this._store.clear(); }

    /**
     * Invalidate all keys containing a string fragment.
     * Useful for cache-busting a category of entries.
     * e.g. cache.invalidateByFragment('/products')
     */
    invalidateByFragment(fragment) {
        for (const key of this._store.keys()) {
            if (key.includes(fragment)) this._store.delete(key);
        }
    }

    get size() { return this._store.size; }
}

/**
 * Two-level cache: in-memory LRU + SessionStorage persistence.
 * Used by ApiClient so responses survive SPA in-page navigation
 * but are cleared when the browser tab closes.
 */
export class SessionLRUCache extends LRUCache {
    constructor(capacity = 80, ttlMs = 5 * 60 * 1000, prefix = 'apicache_') {
        super(capacity, ttlMs);
        this._prefix = prefix;
    }

    get(key) {
        // 1. Try memory first
        const mem = super.get(key);
        if (mem !== null) return mem;

        // 2. Fallback to SessionStorage
        try {
            const raw = sessionStorage.getItem(this._prefix + key);
            if (!raw) return null;
            const entry = JSON.parse(raw);
            if (Date.now() <= entry.expiresAt) {
                // Warm the memory cache
                super.set(key, entry.value, entry.expiresAt - Date.now());
                return entry.value;
            }
            sessionStorage.removeItem(this._prefix + key);
        } catch { /* private mode or quota — silent */ }

        return null;
    }

    set(key, value, ttl = this._ttl) {
        super.set(key, value, ttl);
        try {
            sessionStorage.setItem(
                this._prefix + key,
                JSON.stringify({ value, expiresAt: Date.now() + ttl })
            );
        } catch { /* quota exceeded — memory cache still serves */ }
    }

    invalidateByFragment(fragment) {
        super.invalidateByFragment(fragment);
        try {
            Object.keys(sessionStorage)
                .filter(k => k.startsWith(this._prefix) && k.includes(fragment))
                .forEach(k => sessionStorage.removeItem(k));
        } catch { /* silent */ }
    }

    clear() {
        super.clear();
        try {
            Object.keys(sessionStorage)
                .filter(k => k.startsWith(this._prefix))
                .forEach(k => sessionStorage.removeItem(k));
        } catch { /* silent */ }
    }
}
