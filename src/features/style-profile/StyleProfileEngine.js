/**
 * Style Profile Engine Feature Module
 * File: src/features/style-profile/StyleProfileEngine.js
 *
 * Responsibility:
 *   - Builds and maintains a rich user fashion preference profile
 *   - Infers implicit preferences from browsing and purchase behavior
 *   - Exposes profile data to be consumed by other feature modules
 *     (OutfitStylist, BundleRecommender, StyleQuiz)
 *   - Zero DOM dependency — operates entirely on state
 */

import { appStore } from '../../core/AppState.js';

// ─────────────────────────────────────────────────────────────────────────────
// Profile schema — defines every field the engine can populate.
// Fields may be set explicitly (quiz) or inferred (behavior tracking).
// ─────────────────────────────────────────────────────────────────────────────
const DEFAULT_PROFILE = {
    // Physical measurements
    height: null,
    weight: null,
    predictedSize: null,

    // Taste attributes (populated by quiz or inferred from clicks/purchases)
    preferredStyles: [],       // e.g., ['كاجوال', 'رسمي', 'رياضي']
    preferredColors: [],       // e.g., ['أبيض', 'أسود', 'بيج']
    preferredOccasions: [],    // e.g., ['شغل', 'نزهة', 'سهرة']
    preferredBrands: [],

    // Behavioral signals (implicit preference tracking)
    viewedCategories: {},      // { 'جينز': 5, 'قمصان': 2 } — view counts
    purchasedCategories: {},   // stronger signal than views
    savedCategories: {},       // wishlist signals

    // Meta
    completedQuiz: false,
    profileScore: 0,           // 0-100 completeness score
    lastUpdated: null,
};

export default class StyleProfileEngine {

    /**
     * Retrieves the current style profile from state.
     * Always merges with DEFAULT_PROFILE to guarantee all fields exist.
     * @returns {Object}
     */
    static getProfile() {
        return { ...DEFAULT_PROFILE, ...appStore.state.styleProfile };
    }

    /**
     * Explicitly update specific fields in the profile (e.g., from a settings form).
     * Accepts a partial object — only provided fields are overwritten.
     * @param {Object} updates - Partial profile fields
     */
    static updateProfile(updates = {}) {
        const current = this.getProfile();
        const merged = { ...current, ...updates, lastUpdated: new Date().toISOString() };
        merged.profileScore = this._computeScore(merged);
        appStore.dispatch('UPDATE_STYLE_PROFILE', merged);
    }

    /**
     * Implicit signal: Called by UI when user views a product detail page.
     * Increments the view count for product categories to infer taste over time.
     * @param {Object} product - Formatted product object
     */
    static trackProductView(product) {
        const profile = this.getProfile();
        const updated = { ...profile.viewedCategories };

        product.categories.forEach(cat => {
            updated[cat.name] = (updated[cat.name] ?? 0) + 1;
        });

        this.updateProfile({ viewedCategories: updated });
    }

    /**
     * Implicit signal: Called by CartService after a successful purchase.
     * Purchase signals carry significantly more intent weight than views.
     * @param {Array} purchasedProducts
     */
    static trackPurchase(purchasedProducts = []) {
        const profile = this.getProfile();
        const updated = { ...profile.purchasedCategories };

        purchasedProducts.forEach(product => {
            product.categories.forEach(cat => {
                updated[cat.name] = (updated[cat.name] ?? 0) + 1;
            });
        });

        this.updateProfile({ purchasedCategories: updated });
    }

    /**
     * Implicit signal: Called by WishlistService on wishlist toggling.
     * @param {Object} product
     */
    static trackWishlistAdd(product) {
        const profile = this.getProfile();
        const updated = { ...profile.savedCategories };

        product.categories.forEach(cat => {
            updated[cat.name] = (updated[cat.name] ?? 0) + 1;
        });

        this.updateProfile({ savedCategories: updated });
    }

    /**
     * Derives a sorted list of the user's most-preferred categories
     * by combining behavioral signals with different weight multipliers.
     * Used by: OutfitStylist, BundleRecommender
     * @returns {Array<{category: string, score: number}>}
     */
    static getRankedPreferences() {
        const profile = this.getProfile();
        const allCategories = new Set([
            ...Object.keys(profile.viewedCategories),
            ...Object.keys(profile.purchasedCategories),
            ...Object.keys(profile.savedCategories),
        ]);

        const WEIGHTS = { view: 1, wishlist: 2, purchase: 5 };

        const ranked = [...allCategories].map(category => ({
            category,
            score:
                (profile.viewedCategories[category]   ?? 0) * WEIGHTS.view +
                (profile.savedCategories[category]     ?? 0) * WEIGHTS.wishlist +
                (profile.purchasedCategories[category] ?? 0) * WEIGHTS.purchase,
        }));

        return ranked.sort((a, b) => b.score - a.score);
    }

    /**
     * Checks if the user has a mature enough profile for personalization.
     * Modules should call this before making profile-dependent decisions.
     * @param {number} minScore - Minimum profile completeness score (0-100)
     * @returns {boolean}
     */
    static hasUsableProfile(minScore = 30) {
        return this.getProfile().profileScore >= minScore;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Computes a 0-100 profile completeness score.
     * Used to determine when personalization becomes meaningful.
     */
    static _computeScore(profile) {
        let score = 0;
        if (profile.height)                          score += 10;
        if (profile.weight)                          score += 10;
        if (profile.predictedSize)                   score += 10;
        if (profile.preferredStyles.length > 0)      score += 15;
        if (profile.preferredColors.length > 0)      score += 10;
        if (profile.preferredOccasions.length > 0)   score += 10;
        if (profile.completedQuiz)                   score += 15;
        if (Object.keys(profile.purchasedCategories).length > 0) score += 10;
        if (Object.keys(profile.savedCategories).length > 0)     score += 10;
        return Math.min(score, 100);
    }
}
