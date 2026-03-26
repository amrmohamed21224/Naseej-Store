/**
 * Smart Bundle Recommender Feature Module
 * File: src/features/bundle-recommender/BundleRecommender.js
 *
 * Responsibility:
 *   - Suggest groups of products that naturally belong together (smart bundles)
 *   - Combine WooCommerce product relationships with style profile signals
 *   - Offer bundle discounts as a business incentive (pricing logic)
 *   - Persist recommended bundles in the global store
 *   - No DOM code — pure data processing
 */

import { appStore } from '../../core/AppState.js';
import ProductService from '../../services/product.service.js';
import StyleProfileEngine from '../style-profile/StyleProfileEngine.js';

// Bundle types define different merchandising strategies
const BUNDLE_TYPES = {
    COMPLETE_LOOK:       'complete_look',       // e.g., top + bottom + shoes
    WORK_OUTFIT:         'work_outfit',
    WEEKEND_CASUAL:      'weekend_casual',
    OCCASION:            'occasion',            // e.g., wedding guest
    PERSONALIZED:        'personalized',        // Profile-driven bundle
};

// Bundle-level discount configuration (Business Rule)
const BUNDLE_DISCOUNT = {
    2: 0.05,   // 5% off for bundles of 2
    3: 0.10,   // 10% off for bundles of 3
    4: 0.15,   // 15% off for bundles of 4 or more
};

export default class BundleRecommender {

    /**
     * Primary method: Generate smart bundle recommendations.
     *
     * Strategy:
     *   1. If user has a mature style profile → personalized bundles
     *   2. If viewing a specific product → context-aware bundles
     *   3. Otherwise → curated editorial bundles from product catalog
     *
     * @param {Object|null} contextProduct - Optional seed product being viewed
     * @returns {Promise<Array<Object>>} Array of bundle objects
     */
    static async recommendBundles(contextProduct = null) {
        const productPool = await ProductService.getProducts({ per_page: 50 });

        let bundles = [];

        // Strategy 1: Personalized bundles from style signal
        if (StyleProfileEngine.hasUsableProfile(40)) {
            const personalBundle = this._buildProfileBundle(productPool);
            if (personalBundle) bundles.push(personalBundle);
        }

        // Strategy 2: Cross-sell / context-aware bundle from current view
        if (contextProduct) {
            const contextBundle = this._buildContextBundle(contextProduct, productPool);
            if (contextBundle) bundles.push(contextBundle);
        }

        // Strategy 3: Always include curated editorial bundles (safe fallback)
        const editorialBundles = this._buildEditorialBundles(productPool);
        bundles = [...bundles, ...editorialBundles];

        // Apply pricing to every bundle
        const pricedBundles = bundles.map(bundle => this._applyBundlePricing(bundle));

        // Persist to global state
        appStore.dispatch('SET_BUNDLES', pricedBundles);

        return pricedBundles;
    }

    /**
     * Retrieve the last generated bundles directly from state (no API call).
     * @returns {Array}
     */
    static getCachedBundles() {
        return appStore.state.bundles;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Bundle Construction Strategies (Private)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Strategy 1: Build a bundle using the user's top-ranked category preferences.
     */
    static _buildProfileBundle(pool) {
        const ranked = StyleProfileEngine.getRankedPreferences();
        if (ranked.length < 2) return null;

        // Take the top 2 preferred categories and find matching products
        const topCats = ranked.slice(0, 2).map(r => r.category);
        const items = topCats
            .map(cat => pool.find(p => p.categories.some(c => c.name === cat) && p.inStock))
            .filter(Boolean);

        if (items.length < 2) return null;

        return {
            id:    `bundle_profile_${Date.now()}`,
            type:  BUNDLE_TYPES.PERSONALIZED,
            title: 'مختار خصيصاً لأسلوبك',
            items,
        };
    }

    /**
     * Strategy 2: Build a bundle from a context product using its WooCommerce related IDs.
     */
    static _buildContextBundle(contextProduct, pool) {
        const relatedProducts = pool.filter(p =>
            contextProduct.relatedIds?.includes(p.id) && p.inStock && p.id !== contextProduct.id
        ).slice(0, 2); // Max 2 companions

        if (relatedProducts.length === 0) return null;

        return {
            id:    `bundle_ctx_${contextProduct.id}_${Date.now()}`,
            type:  BUNDLE_TYPES.COMPLETE_LOOK,
            title: `أتمم إطلالتك مع ${contextProduct.name}`,
            items: [contextProduct, ...relatedProducts],
        };
    }

    /**
     * Strategy 3: Build curated editorial bundles based on occasion mapping.
     */
    static _buildEditorialBundles(pool) {
        const themes = [
            { type: BUNDLE_TYPES.WORK_OUTFIT,    title: 'طقم العمل المثالي',  cats: ['قمصان', 'بناطيل', 'أحذية'] },
            { type: BUNDLE_TYPES.WEEKEND_CASUAL, title: 'لوك الويك إند',      cats: ['تيشيرتات', 'جينز', 'أحذية رياضية'] },
            { type: BUNDLE_TYPES.OCCASION,       title: 'إطلالة مناسبة زفاف', cats: ['فساتين', 'أحذية كعب', 'إكسسوارات'] },
        ];

        return themes.map(theme => {
            const items = theme.cats
                .map(cat => pool.find(p => p.categories.some(c => c.name === cat) && p.inStock))
                .filter(Boolean);

            if (items.length < 2) return null;

            return { id: `bundle_editorial_${theme.type}_${Date.now()}`, ...theme, items };
        }).filter(Boolean);
    }

    /**
     * Applies a tiered discount to a bundle's total price.
     * Adds originalTotal, discountPct, and finalTotal to the bundle object.
     */
    static _applyBundlePricing(bundle) {
        const count       = bundle.items.length;
        const discountPct = BUNDLE_DISCOUNT[count] ?? BUNDLE_DISCOUNT[4]; // cap at 4+
        const original    = bundle.items.reduce((sum, p) => sum + p.price, 0);
        const final       = parseFloat((original * (1 - discountPct)).toFixed(2));

        return {
            ...bundle,
            originalTotal: original,
            discountPercent: discountPct * 100,
            finalTotal: final,
            savings: parseFloat((original - final).toFixed(2)),
        };
    }
}
