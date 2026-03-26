/**
 * AI Outfit Stylist Feature Module
 * File: src/features/outfit-stylist/OutfitStylist.js
 *
 * Responsibility:
 *   - Accept a "seed" product (e.g., a trouser the user is viewing)
 *   - Apply rule-based and preference-aware logic to suggest a complete outfit
 *   - Save/delete outfits to/from global state
 *   - Completely decoupled from the DOM — returns pure data for UI layers
 */

import { appStore } from '../../core/AppState.js';
import ProductService from '../../services/product.service.js';

// ─────────────────────────────────────────────────────────────────────────────
// Styling rule matrix:
// Maps a product category to the categories that best complement it.
// This acts as a lightweight "knowledge graph" for outfit logic.
// ─────────────────────────────────────────────────────────────────────────────
const OUTFIT_RULES = {
    'بناطيل':     ['قمصان', 'تيشيرتات', 'جاكيتات', 'أحذية'],
    'جينز':       ['تيشيرتات', 'قمصان', 'أحذية رياضية', 'جاكيتات'],
    'تنانير':     ['توبات', 'بلوزات', 'أحذية كعب'],
    'فساتين':     ['أحذية كعب', 'إكسسوارات', 'حقائب'],
    'قمصان':      ['بناطيل', 'جينز', 'أحذية'],
    'تيشيرتات':   ['جينز', 'بناطيل رياضية', 'أحذية رياضية'],
    'جاكيتات':    ['جينز', 'بناطيل', 'تيشيرتات'],
};

export default class OutfitStylist {

    /**
     * Core method: Given a seed product, build a full outfit suggestion.
     *
     * @param {Object} seedProduct - The formatted product object (from ProductService)
     * @returns {Promise<Object>} A complete outfit object ready for the UI
     */
    static async buildOutfit(seedProduct) {
        if (!seedProduct?.id) {
            throw new Error('[OutfitStylist] A valid seed product is required.');
        }

        const styleProfile = appStore.state.styleProfile;

        // 1. Identify the seed product's primary category
        const primaryCategory = this._getPrimaryCategory(seedProduct.categories);

        // 2. Determine which complementary categories to look for
        const complementaryCategories = OUTFIT_RULES[primaryCategory] ?? [];

        // 3. Fetch a pool of candidate products (using cached service layer)
        const candidatePool = await ProductService.getProducts({ per_page: 30 });

        // 4. Score and select the best complement per category slot
        const companions = complementaryCategories
            .map(targetCategory => this._selectBestMatch(candidatePool, targetCategory, styleProfile, seedProduct.id))
            .filter(Boolean); // Remove any unmatched slots

        // 5. Assemble the outfit object
        const outfit = {
            id: `outfit_${seedProduct.id}_${Date.now()}`,
            seedProduct,
            companions,
            totalPrice: [seedProduct, ...companions].reduce((sum, p) => sum + p.price, 0),
            generatedAt: new Date().toISOString(),
        };

        return outfit;
    }

    /**
     * Saves a finalized outfit to the global state and localStorage.
     * @param {Object} outfit - A complete outfit object returned by buildOutfit()
     */
    static saveOutfit(outfit) {
        appStore.dispatch('SAVE_OUTFIT', outfit);
    }

    /**
     * Removes a saved outfit from global state by its unique ID.
     * @param {string} outfitId
     */
    static deleteOutfit(outfitId) {
        appStore.dispatch('DELETE_OUTFIT', outfitId);
    }

    /**
     * Returns all currently saved outfits from state.
     * @returns {Array}
     */
    static getSavedOutfits() {
        return appStore.state.outfits;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Extracts the first recognized category name from a product's category array.
     * @param {Array} categories - WooCommerce category objects [{id, name, slug}]
     * @returns {string|null}
     */
    static _getPrimaryCategory(categories = []) {
        const knownCategories = Object.keys(OUTFIT_RULES);
        for (const cat of categories) {
            if (knownCategories.includes(cat.name)) return cat.name;
        }
        return categories[0]?.name ?? null;
    }

    /**
     * Scores products in the pool and selects the best match for a target category.
     * Scoring criteria (priority order):
     *   1. Category match
     *   2. In stock
     *   3. On sale (preferred)
     *   4. Style profile preference alignment (preferred color, brand)
     *
     * @param {Array}  pool           - All candidate products
     * @param {string} targetCategory - The category we are trying to fill
     * @param {Object} profile        - User's style profile from state
     * @param {number} excludeId      - Exclude seed product from matches
     * @returns {Object|null}         - Best matched product or null
     */
    static _selectBestMatch(pool, targetCategory, profile, excludeId) {
        const candidates = pool.filter(p => {
            if (p.id === excludeId) return false;
            return p.categories.some(c => c.name === targetCategory);
        });

        if (candidates.length === 0) return null;

        // Score each candidate
        const scored = candidates.map(product => {
            let score = 0;
            if (product.inStock) score += 10;
            if (product.salePrice !== null) score += 5;
            // Preferred size availability would add score here (requires attribute check)
            if (profile.preferredBrands?.includes(product.brand)) score += 3;
            return { product, score };
        });

        // Return top-scored candidate
        scored.sort((a, b) => b.score - a.score);
        return scored[0].product;
    }
}
