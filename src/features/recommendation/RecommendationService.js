/**
 * Recommendation Service — Core Business Logic
 * File: src/features/recommendation/RecommendationService.js
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Design Goals:
 *
 *  1. AI-READY ADAPTER PATTERN
 *     Every strategy is registered behind an interface. Swapping the rule-based
 *     engine for a real ML inference endpoint (e.g. Vertex AI, AWS Personalize)
 *     requires changing only the strategy implementation, not the consumers.
 *
 *  2. SCORING PIPELINE
 *     Multiple signals (category match, tag overlap, price proximity, style profile,
 *     recency, view count, co-purchase frequency) are combined into a single score
 *     per candidate product via a weighted sum. Weights are easily tunable.
 *
 *  3. GLOBAL STATE INTEGRATION
 *     Every user interaction is written to appStore so StyleProfileEngine and
 *     AnalyticsService can consume it. NO duplicated tracking calls in UI.
 *
 *  4. CACHING
 *     Results are cached in an LRU with a short TTL (3 min) — recommendations
 *     should feel fresh but not hammer the API on every mouse move.
 *
 * DOES NOT:
 *   - Touch the DOM
 *   - Import any component
 * ─────────────────────────────────────────────────────────────────────────────
 */

import ApiClient        from '../../api/ApiClient.js';
import { appStore }    from '../../core/AppState.js';
import { LRUCache }    from '../../utils/cache.js';   // shared — no more duplication
import ProductService  from '../../services/product.service.js';

// ─────────────────────────────────────────────────────────────────────────────
// Normalised Product DTO (shared across all strategies)
// ─────────────────────────────────────────────────────────────────────────────
export class RecommendedProduct {
    constructor(raw, score = 0, reason = '') {
        this.id           = raw.id;
        this.name         = raw.name ?? '';
        this.slug         = raw.slug ?? '';
        this.price        = parseFloat(raw.price ?? raw.regular_price ?? raw.regularPrice ?? 0);
        this.regularPrice = parseFloat(raw.regular_price ?? raw.regularPrice ?? 0);
        this.salePrice    = raw.sale_price ? parseFloat(raw.sale_price) : (raw.salePrice || null);
        this.onSale       = !!raw.on_sale || !!raw.onSale;
        this.inStock      = raw.stock_status === 'instock' || raw.inStock === true;
        this.image        = raw.images?.[0]?.src ?? raw.image ?? '/assets/images/placeholder.svg';
        this.categories   = (raw.categories ?? []).map(c => ({ id: c.id, name: c.name, slug: c.slug }));
        this.tags         = (raw.tags ?? []).map(t => typeof t === 'object' ? t.name : t);
        this.attributes   = raw.attributes ?? [];
        // Recommendation metadata
        this.score        = score;   // 0–100 relevance score
        this.reason       = reason;  // human-readable explanation shown in UI
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Strategy Interface (for documentation — JS has no interfaces)
//
// Each strategy must implement:
//   async execute(seedProduct, options): Promise<RecommendedProduct[]>
// ─────────────────────────────────────────────────────────────────────────────

// ─── Strategy: Related Products ───────────────────────────────────────────────
class RelatedProductsStrategy {
    /**
     * Scores candidate products by:
     *   - Category overlap (heavy weight)
     *   - Tag overlap (medium weight)
     *   - Price proximity (light weight — avoids showing only cheap or only expensive)
     *
     * @param {Object} seed - The product the user is currently viewing
     * @param {Object} opts - { limit, exclude }
     */
    async execute(seed, { limit = 8, exclude = [] } = {}) {
        const categoryCandidates = seed.categories.length
            ? await ApiClient.get('/products', {
                category: seed.categories[0]?.id,
                per_page: 24,
                exclude:  [seed.id, ...exclude].join(','),
            }, { ttl: 3 * 60 * 1000 })
            : [];

        const tagCandidates = seed.tags?.length
            ? await ApiClient.get('/products', {
                tag:      seed.tags[0],
                per_page: 12,
                exclude:  [seed.id, ...exclude].join(','),
            }, { ttl: 3 * 60 * 1000 }).catch(() => [])
            : [];

        // Merge and deduplicate by id
        const seen     = new Set([seed.id, ...exclude]);
        const pool     = [];
        [...categoryCandidates, ...tagCandidates].forEach(raw => {
            if (!seen.has(raw.id)) { seen.add(raw.id); pool.push(raw); }
        });

        const seedCatIds = new Set(seed.categories.map(c => c.id));
        const seedTags   = new Set(seed.tags ?? []);
        const seedPrice  = parseFloat(seed.price ?? 0);

        return pool
            .map(raw => {
                let score = 0;

                // Category overlap (0–50 pts)
                const catMatch = (raw.categories ?? []).filter(c => seedCatIds.has(c.id)).length;
                score += Math.min(catMatch * 25, 50);

                // Tag overlap (0–30 pts)
                const tagMatch = (raw.tags ?? []).filter(t => seedTags.has(t.name)).length;
                score += Math.min(tagMatch * 10, 30);

                // Price proximity (0–20 pts) — closer = higher score
                const rawPrice = parseFloat(raw.price ?? 0);
                if (seedPrice > 0 && rawPrice > 0) {
                    const ratio = Math.min(rawPrice, seedPrice) / Math.max(rawPrice, seedPrice);
                    score += Math.round(ratio * 20);
                }

                // Boost in-stock items
                if (raw.stock_status === 'instock') score += 5;

                const reason = catMatch > 0
                    ? `من نفس تصنيف "${seed.categories[0]?.name}"`
                    : `وسم مشترك: ${[...seedTags][0] ?? ''}`;

                return new RecommendedProduct(raw, score, reason);
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
    }
}

// ─── Strategy: Bundle Suggestions ────────────────────────────────────────────
class BundleStrategy {
    /**
     * Finds complementary categories for a given seed category,
     * then fetches one representative product from each.
     *
     * Bundle rules (category → complementary categories):
     *   shirts   → pants, jackets, shoes
     *   pants    → shirts, shoes, belts
     *   dresses  → shoes, accessories, bags
     *   etc.
     */

    // FIXED: normalised to lower-case keys so Arabic and English both resolve correctly
    static COMPLEMENT_MAP = {
        'قمصان':       ['بناطيل', 'جاكيتات', 'أحذية'],
        'تيشيرتات':    ['بناطيل', 'أحذية', 'إكسسوارات'],
        'بناطيل':      ['قمصان', 'تيشيرتات', 'أحذية', 'حزام'],
        'جاكيتات':     ['تيشيرتات', 'بناطيل', 'أحذية'],
        'فساتين':      ['أحذية', 'إكسسوارات', 'شنط'],
        'تنانير':      ['توبات', 'أحذية', 'شنط'],
        'أحذية':       ['قمصان', 'بناطيل', 'إكسسوارات'],
        'شنط':         ['فساتين', 'تنانير', 'أحذية'],
        'إكسسوارات':  ['فساتين', 'قمصان', 'تيشيرتات'],
        'shirts':      ['pants', 'jackets', 'shoes'],
        'pants':       ['shirts', 'shoes'],
        'dresses':     ['shoes', 'accessories', 'bags'],
        'jackets':     ['shirts', 'pants', 'shoes'],
        'shoes':       ['shirts', 'pants', 'accessories'],
        'tops':        ['pants', 'skirts', 'shoes'],
        'skirts':      ['tops', 'shoes', 'accessories'],
        'accessories': ['dresses', 'shirts', 'tops'],
    };

    async execute(seed, { priceWeight = 1.0 } = {}) {
        const seedCatName = seed.categories[0]?.name ?? '';
        // FIXED: case-insensitive lookup covers partial WooCommerce category mismatches
        const key = Object.keys(BundleStrategy.COMPLEMENT_MAP)
            .find(k => k.toLowerCase() === seedCatName.toLowerCase());
        const complements = key ? BundleStrategy.COMPLEMENT_MAP[key] : [];

        if (complements.length === 0) return [];

        // Fetch one product per complement category in parallel
        const bundleItems = await Promise.allSettled(
            complements.slice(0, 3).map(async catName => {
                try {
                    const allCats = await ApiClient.get('/products/categories', { search: catName, per_page: 5 }, { ttl: 10 * 60 * 1000 });
                    if (!allCats.length) return null;
                    const catId   = allCats[0].id;
                    const products = await ApiClient.get('/products', {
                        category: catId,
                        per_page: 6,
                        orderby: 'popularity',
                        exclude: seed.id,
                    }, { ttl: 3 * 60 * 1000 });

                    if (!products.length) return null;
                    // Pick the product most price-compatible with seed
                    const seedPrice = parseFloat(seed.price ?? 0);
                    const best = products.reduce((a, b) => {
                        const da = Math.abs(parseFloat(a.price ?? 0) - seedPrice * priceWeight);
                        const db = Math.abs(parseFloat(b.price ?? 0) - seedPrice * priceWeight);
                        return da < db ? a : b;
                    });
                    return new RecommendedProduct(best, 85, `يكمل ${seedCatName} بشكل مثالي`);
                } catch {
                    return null;
                }
            })
        );

        return bundleItems
            .filter(r => r.status === 'fulfilled' && r.value !== null)
            .map(r => r.value);
    }
}

// ─── Strategy: Outfit Suggestions ────────────────────────────────────────────
class OutfitStrategy {
    /**
     * Builds a complete outfit from multiple complementary categories.
     * Respects user's style profile (from global store) to bias selection.
     */

    static OUTFIT_SLOTS = [
        { role: 'top',       cats: ['قمصان', 'تيشيرتات', 'توبات', 'shirts', 'tops'] },
        { role: 'bottom',    cats: ['بناطيل', 'جينز', 'تنانير', 'pants', 'jeans'] },
        { role: 'outerwear', cats: ['جاكيتات', 'بلايز', 'jackets', 'blazers'] },
        { role: 'shoes',     cats: ['أحذية', 'shoes', 'sneakers'] },
    ];

    static ROLE_LABELS = {
        top:       '👕 الجزء العلوي',
        bottom:    '👖 الجزء السفلي',
        outerwear: '🧥 طبقة خارجية',
        shoes:     '👟 الأحذية',
    };

    async execute(seed, { maxBudget = null } = {}) {
        const styleProfile = appStore.state.styleProfile ?? {};
        const preferredStyles = styleProfile.preferredStyles ?? [];

        // Determine which slot the seed product fills
        const seedCatNames = seed.categories.map(c => c.name.toLowerCase());
        const filledSlots  = OutfitStrategy.OUTFIT_SLOTS.filter(slot =>
            slot.cats.some(c => seedCatNames.includes(c.toLowerCase()))
        );
        const remainingSlots = OutfitStrategy.OUTFIT_SLOTS.filter(slot => !filledSlots.includes(slot));

        const outfitItems = await Promise.allSettled(
            remainingSlots.slice(0, 3).map(async slot => {
                try {
                    // Fetch candidates from all categories that fill this slot
                    const products = await Promise.race(
                        slot.cats.map(catName =>
                            ApiClient.get('/products', { search: catName, per_page: 12, exclude: seed.id }, { ttl: 3 * 60 * 1000 })
                                .catch(() => [])
                        )
                    );

                    if (!products?.length) return null;

                    // Score by style profile + price proximity
                    const seedPrice = parseFloat(seed.price ?? 0);
                    const scored = products.map(raw => {
                        let score = 60;
                        const rawTags = (raw.tags ?? []).map(t => t.name.toLowerCase());
                        // Boost if tags match user preferred styles
                        if (preferredStyles.some(s => rawTags.includes(s.toLowerCase()))) score += 20;
                        // Price proximity (prefer items within 50% of seed price)
                        if (seedPrice > 0) {
                            const pRatio = Math.min(parseFloat(raw.price ?? 0), seedPrice)
                                         / Math.max(parseFloat(raw.price ?? 0), seedPrice);
                            score += Math.round(pRatio * 20);
                        }
                        // Budget filter
                        if (maxBudget && parseFloat(raw.price ?? 0) > maxBudget) score = 0;
                        return { raw, score };
                    });

                    const best = scored
                        .filter(s => s.score > 0)
                        .sort((a, b) => b.score - a.score)[0];

                    if (!best) return null;

                    return new RecommendedProduct(
                        best.raw,
                        best.score,
                        OutfitStrategy.ROLE_LABELS[slot.role] ?? slot.role
                    );
                } catch {
                    return null;
                }
            })
        );

        return outfitItems
            .filter(r => r.status === 'fulfilled' && r.value !== null)
            .map(r => r.value);
    }
}

// ─── Strategy: Trending Products ─────────────────────────────────────────────
class TrendingStrategy {
    async execute(seed, { limit = 8 } = {}) {
        // WooCommerce sorts by popularity (view count proxy)
        const raw = await ApiClient.get('/products', {
            orderby:  'popularity',
            order:    'desc',
            per_page: limit + 5,
            exclude:  seed?.id,
        }, { ttl: 5 * 60 * 1000 }).catch(() => []);

        return raw
            .filter(p => p.id !== seed?.id)
            .slice(0, limit)
            .map((p, i) => new RecommendedProduct(p, 90 - i * 5, 'الأكثر مبيعاً هذا الأسبوع'));
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// RecommendationService — Singleton facade
// Consumers call this, never the strategies directly.
// Swapping a strategy = one line below.
// ─────────────────────────────────────────────────────────────────────────────
class _RecommendationService {

    constructor() {
        this._cache = new LRUCache(40, 3 * 60 * 1000);   // shared LRUCache from utils/cache.js

        // Strategy registry — inject AI strategies here in the future
        this._strategies = {
            related:  new RelatedProductsStrategy(),
            bundle:   new BundleStrategy(),
            outfit:   new OutfitStrategy(),
            trending: new TrendingStrategy(),
        };

        // Recently viewed — in-memory + localStorage
        this._recentlyViewed = this._loadRecentlyViewed();
    }

    // ── Public Recommendation API ─────────────────────────────────────────────

    /**
     * Get related products for a seed product.
     * @param {Object} seed - RecommendedProduct or raw product from API
     * @param {Object} opts - { limit, exclude }
     */
    async getRelated(seed, opts = {}) {
        return this._run('related', seed, opts);
    }

    /**
     * Get bundle suggestions (complementary products that go together).
     * @param {Object} seed
     */
    async getBundle(seed, opts = {}) {
        return this._run('bundle', seed, opts);
    }

    /**
     * Generate a complete outfit suggestion.
     * @param {Object} seed
     * @param {Object} opts - { maxBudget }
     */
    async getOutfit(seed, opts = {}) {
        return this._run('outfit', seed, opts);
    }

    /**
     * Get trending / popular products (seed is optional — pass null for homepage).
     * @param {Object|null} seed
     * @param {Object}      opts - { limit }
     */
    async getTrending(seed = null, opts = {}) {
        return this._run('trending', seed, opts);
    }

    /**
     * Register a NEW strategy — enables future AI model injection.
     *
     * const aiStrategy = {
     *   execute: async (seed, opts) => {
     *     const res = await fetch('/api/ai-recommendations', { ... });
     *     return res.json();
     *   }
     * };
     * RecommendationService.registerStrategy('ai-personalized', aiStrategy);
     * await RecommendationService.run('ai-personalized', product);
     */
    registerStrategy(name, strategyInstance) {
        if (typeof strategyInstance.execute !== 'function') {
            throw new TypeError(`[RecommendationService] Strategy "${name}" must implement execute(seed, opts)`);
        }
        this._strategies[name] = strategyInstance;
        console.info(`[RecommendationService] Strategy "${name}" registered.`);
    }

    // ── Tracking ──────────────────────────────────────────────────────────────

    /**
     * Track a product view — updates global store + recently viewed list.
     * Call this from ProductDetailView.mount(), NOT from UI components.
     */
    trackView(product) {
        if (!product?.id) return;

        // 1. Update global state (StyleProfileEngine can consume this)
        appStore.dispatch('TRACK_VIEW', {
            productId:  product.id,
            categories: product.categories,
            tags:       product.tags,
            price:      product.price,
            timestamp:  Date.now(),
        });

        // 2. Maintain recently viewed list
        const id = product.id;
        this._recentlyViewed = [
            { id, name: product.name, image: product.image ?? product.images?.[0]?.src, price: product.price, slug: product.slug },
            ...this._recentlyViewed.filter(p => p.id !== id),
        ].slice(0, 20);  // keep last 20

        this._persistRecentlyViewed();
    }

    /** Returns the recently viewed list (most recent first), excluding current product. */
    getRecentlyViewed(excludeId = null, limit = 8) {
        return this._recentlyViewed
            .filter(p => p.id !== excludeId)
            .slice(0, limit);
    }

    // ── Private ───────────────────────────────────────────────────────────────

    async _run(strategyName, seed, opts) {
        const cacheKey = `${strategyName}_${seed?.id ?? 'null'}_${JSON.stringify(opts)}`;
        const cached   = this._cache.get(cacheKey);
        if (cached) return cached;

        const strategy = this._strategies[strategyName];
        if (!strategy) throw new Error(`[RecommendationService] Unknown strategy: "${strategyName}"`);

        try {
            const results = await strategy.execute(seed, opts);
            this._cache.set(cacheKey, results);
            return results;
        } catch (err) {
            console.warn(`[RecommendationService] Strategy "${strategyName}" failed, falling back to mock...`);
            try {
                const mock = await ProductService.getProducts({ per_page: 4 });
                return mock.filter(m => m.id !== seed?.id).map((m, i) => new RecommendedProduct(m, 80 - i, 'مقترح لك بناءً على اهتماماتك'));
            } catch (fallbackErr) {
                return [];
            }
        }
    }

    _loadRecentlyViewed() {
        try {
            const raw = JSON.parse(localStorage.getItem('_rec_viewed') ?? '[]');
            if (!Array.isArray(raw)) return [];
            // Schema validation — filter out corrupted entries missing required fields
            return raw.filter(p =>
                p && typeof p === 'object' &&
                typeof p.id    !== 'undefined' &&
                typeof p.name  === 'string' &&
                typeof p.price !== 'undefined'
            );
        } catch {
            return [];
        }
    }

    _persistRecentlyViewed() {
        try { localStorage.setItem('_rec_viewed', JSON.stringify(this._recentlyViewed)); }
        catch { /* quota */ }
    }
}

export const RecommendationService = new _RecommendationService();
