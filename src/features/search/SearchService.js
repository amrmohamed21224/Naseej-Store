/**
 * Search Service — Business Logic & Data Layer
 * File: src/features/search/SearchService.js
 *
 * Responsibilities (ONLY this file):
 *   - Build structured query objects from raw user input
 *   - Communicate with ApiClient (never touches DOM)
 *   - Map raw WooCommerce responses to clean SearchResult DTOs
 *   - Maintain an LRU cache of recent query results
 *   - Emit search state to the global Store
 *
 * DOES NOT:
 *   - Touch the DOM
 *   - Know anything about the dropdown or view
 *   - Call fetch() directly
 */

import ApiClient      from '../../api/ApiClient.js';
import { appStore }  from '../../core/AppState.js';
import { debounce }  from '../../utils/performance.js';
import { LRUCache }  from '../../utils/cache.js';     // shared — replaces local duplicate

// ─────────────────────────────────────────────────────────────────────────────
// Search Result DTO
// Normalises every result into a consistent shape regardless of endpoint.
// ─────────────────────────────────────────────────────────────────────────────
export class SearchResult {
    constructor(raw) {
        this.id          = raw.id;
        this.type        = raw.type ?? 'simple';       // WooCommerce product type
        this.name        = raw.name ?? '';
        this.slug        = raw.slug ?? '';
        this.price       = parseFloat(raw.price ?? raw.regular_price ?? 0);
        this.regularPrice= parseFloat(raw.regular_price ?? 0);
        this.salePrice   = raw.sale_price ? parseFloat(raw.sale_price) : null;
        this.onSale      = !!raw.on_sale;
        this.inStock     = raw.stock_status === 'instock';
        this.image       = raw.images?.[0]?.src ?? '/assets/images/placeholder.svg';
        this.categories  = (raw.categories ?? []).map(c => ({ id: c.id, name: c.name, slug: c.slug }));
        this.tags        = (raw.tags ?? []).map(t => t.name);
        this.sku         = raw.sku ?? '';
        this.description = (raw.short_description ?? '').replace(/<[^>]+>/g, '').trim();
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// SearchQuery builder
// Converts the raw search parameters (from UI) into a clean API params object.
// Centralises all query-building logic in one place.
// ─────────────────────────────────────────────────────────────────────────────
export class SearchQuery {
    /**
     * @param {Object} params
     * @param {string}  params.query      - Free-text query
     * @param {string}  [params.category] - Category slug
     * @param {string}  [params.tag]      - Tag name
     * @param {number}  [params.minPrice]
     * @param {number}  [params.maxPrice]
     * @param {string}  [params.orderby]  - 'popularity' | 'price' | 'date' | 'rating'
     * @param {string}  [params.order]    - 'asc' | 'desc'
     * @param {number}  [params.page]     - For pagination
     * @param {number}  [params.perPage]
     */
    constructor(params = {}) {
        this.query     = (params.query ?? '').trim();
        this.category  = params.category  ?? null;
        this.tag       = params.tag       ?? null;
        this.minPrice  = params.minPrice  ?? null;
        this.maxPrice  = params.maxPrice  ?? null;
        this.orderby   = params.orderby   ?? 'relevance';
        this.order     = params.order     ?? 'desc';
        this.page      = params.page      ?? 1;
        this.perPage   = params.perPage   ?? 20;
    }

    /** Converts to WooCommerce REST API query params */
    toApiParams() {
        const p = {
            per_page: this.perPage,
            page:     this.page,
            orderby:  this.orderby === 'relevance' ? 'date' : this.orderby,
            order:    this.order,
        };

        if (this.query)    p.search   = this.query;
        if (this.category) p.category = this.category;
        if (this.tag)      p.tag      = this.tag;
        if (this.minPrice !== null) p.min_price = this.minPrice;
        if (this.maxPrice !== null) p.max_price = this.maxPrice;

        return p;
    }

    /** Stable cache key — same query = same key regardless of construction order */
    toCacheKey() {
        return JSON.stringify({
            q:   this.query,
            cat: this.category,
            tag: this.tag,
            min: this.minPrice,
            max: this.maxPrice,
            ob:  this.orderby,
            o:   this.order,
            pg:  this.page,
            pp:  this.perPage,
        });
    }

    /** Human-readable summary (used by SearchView for analytics/breadcrumbs) */
    toLabel() {
        const parts = [];
        if (this.query)    parts.push(`"${this.query}"`);
        if (this.category) parts.push(`في ${this.category}`);
        if (this.tag)      parts.push(`تاج: ${this.tag}`);
        if (this.minPrice !== null || this.maxPrice !== null) {
            const range = [
                this.minPrice !== null ? `${this.minPrice} ج.م` : '',
                this.maxPrice !== null ? `${this.maxPrice} ج.م` : '',
            ].filter(Boolean).join(' – ');
            parts.push(`السعر: ${range}`);
        }
        return parts.join(' ، ') || 'كل المنتجات';
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// SearchService — Singleton exported instance
// ─────────────────────────────────────────────────────────────────────────────
class _SearchService {

    constructor() {
        this._resultCache      = new LRUCache(50, 5 * 60 * 1000);
        this._suggestionCache  = new LRUCache(80, 2 * 60 * 1000);
        this._activeController = null;    // AbortController for the running search

        // Trending / recent searches stored locally
        this._recentSearches   = this._loadRecent();
    }

    // ── Public API ────────────────────────────────────────────────────────────

    /**
     * Core search method.
     * Returns a structured result object compatible with both SearchView (full page)
     * and SearchDropdown (quick suggestions).
     *
     * @param {SearchQuery} searchQuery
     * @returns {Promise<{results: SearchResult[], total: number, totalPages: number, query: SearchQuery}>}
     */
    async search(searchQuery) {
        if (!(searchQuery instanceof SearchQuery)) {
            throw new TypeError('[SearchService] search() requires a SearchQuery instance');
        }

        const cacheKey = searchQuery.toCacheKey();

        // 1. Serve from LRU cache instantly
        const cached = this._resultCache.get(cacheKey);
        if (cached) return cached;

        // 2. Cancel any in-flight request
        this._activeController?.abort();
        this._activeController = new AbortController();

        try {
            const apiParams = searchQuery.toApiParams();

            // ── Parallel strategy: WooCommerce search is full-text.
            //    If the query looks like a category search, we also hit categories.
            const response = await ApiClient.get('/products', apiParams, {
                bypassCache: false,
                ttl: 3 * 60 * 1000,
            });

            const results = Array.isArray(response)
                ? response.map(raw => new SearchResult(raw))
                : [];

            // Total count comes from X-WP-Total response header (ApiClient strips headers).
            // For now, estimate from result count. Real implementation reads headers.
            const payload = {
                results,
                total:      results.length,       // ideally from X-WP-Total header
                totalPages: Math.ceil(results.length / searchQuery.perPage),
                query:      searchQuery,
            };

            this._resultCache.set(cacheKey, payload);
            this._saveRecent(searchQuery.query);

            return payload;
        } catch (err) {
            if (err.name === 'AbortError') throw err;  // Let callers handle abort
            console.error('[SearchService] search failed:', err);
            throw new Error('حدث خطأ أثناء البحث. يرجى المحاولة مرة أخرى.');
        } finally {
            this._activeController = null;
        }
    }

    /**
     * Quick-suggestion search — used by SearchDropdown while typing.
     * Always fetches at most 8 results and uses a shorter TTL cache.
     *
     * @param {string} rawQuery
     * @returns {Promise<SearchResult[]>}
     */
    async getSuggestions(rawQuery) {
        const query = rawQuery.trim().toLowerCase();
        if (query.length < 2) return [];

        const cached = this._suggestionCache.get(query);
        if (cached) return cached;

        try {
            const q = new SearchQuery({ query, perPage: 8 });
            const raw = await ApiClient.get('/products', q.toApiParams(), {
                ttl: 2 * 60 * 1000,
            });

            const results = Array.isArray(raw)
                ? raw.map(r => new SearchResult(r))
                : [];

            this._suggestionCache.set(query, results);
            return results;
        } catch (err) {
            if (err.name === 'AbortError') return [];
            console.error('[SearchService] suggestions failed:', err);
            return [];
        }
    }

    /**
     * Fetches all available categories for the filter sidebar.
     * Long TTL — categories rarely change.
     */
    async getCategories() {
        try {
            return await ApiClient.get('/products/categories', {
                per_page: 50,
                hide_empty: true,
                orderby: 'count',
                order: 'desc',
            }, { ttl: 15 * 60 * 1000 });
        } catch {
            return [];
        }
    }

    /**
     * Text highlight helper — marks the matching substring within a result name.
     * Returns an array of { text, highlight: boolean } segments.
     * Pure data, no DOM — the UI component decides how to render.
     *
     * @param {string} text    - Full product name
     * @param {string} query   - Search term
     * @returns {Array<{text: string, highlight: boolean}>}
     */
    highlightSegments(text, query) {
        if (!query || !text) return [{ text, highlight: false }];
        const regex     = new RegExp(`(${this._escapeRegex(query)})`, 'gi');
        const parts     = text.split(regex);
        return parts
            .filter(p => p)
            .map(part => ({
                text:      part,
                highlight: regex.test(part),
            }));
    }

    /** Cancel the currently running search (call on component destroy) */
    abort() { this._activeController?.abort(); }

    /** Clear all caches (useful after a price change, checkout, etc.) */
    clearCache() {
        this._resultCache.clear();
        this._suggestionCache.clear();
    }

    /** Returns the last N unique, non-empty search terms typed by the user */
    getRecentSearches(limit = 6) {
        return this._recentSearches.slice(0, limit);
    }

    removeRecentSearch(term) {
        this._recentSearches = this._recentSearches.filter(t => t !== term);
        this._persistRecent();
    }

    // ── Private ───────────────────────────────────────────────────────────────

    _escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    _loadRecent() {
        try { return JSON.parse(localStorage.getItem('_search_recent') ?? '[]'); }
        catch { return []; }
    }

    _saveRecent(term) {
        if (!term) return;
        const lower = term.toLowerCase();
        this._recentSearches = [lower, ...this._recentSearches.filter(t => t !== lower)].slice(0, 10);
        this._persistRecent();
    }

    _persistRecent() {
        try { localStorage.setItem('_search_recent', JSON.stringify(this._recentSearches)); }
        catch { /* quota exceeded */ }
    }
}

export const SearchService = new _SearchService();
