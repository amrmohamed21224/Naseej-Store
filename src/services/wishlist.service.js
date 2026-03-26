/**
 * Wishlist Service Layer (Business Logic)
 * File: src/services/wishlist.service.js
 */
import { appStore }    from '../core/AppState.js';
import ProductService  from './product.service.js';

export default class WishlistService {

    /** Toggle item in wishlist by ID */
    static toggleWishlist(productId) {
        if (productId == null) return;
        if (this.isInWishlist(productId)) {
            appStore.dispatch('REMOVE_FROM_WISHLIST', parseInt(productId));
        } else {
            appStore.dispatch('ADD_TO_WISHLIST', parseInt(productId));
        }
    }

    static addToWishlist(productId) {
        if (productId == null) return;
        appStore.dispatch('ADD_TO_WISHLIST', parseInt(productId));
    }

    static removeFromWishlist(productId) {
        if (productId == null) return;
        appStore.dispatch('REMOVE_FROM_WISHLIST', parseInt(productId));
    }

    /** @returns {boolean} */
    static isInWishlist(productId) {
        return appStore.state.wishlist.includes(parseInt(productId));
    }

    /** @returns {number} */
    static getCount() {
        return appStore.state.wishlist.length;
    }

    /**
     * Fetch full product objects for all saved wishlist IDs.
     * Always filters strictly — never returns products not in the wishlist.
     * @returns {Promise<Array>}
     */
    static async getWishlistProducts() {
        const ids = appStore.state.wishlist.map(Number);
        if (!ids.length) return [];

        // Always go through _fromMock which does strict ID filtering.
        // When a real API is configured, attempt it first.
        try {
            const products = await ProductService.getProducts({
                include:  ids.join(','),
                per_page: 100,
            });
            // Only return products whose ID is actually in the wishlist
            const filtered = products.filter(p => ids.includes(Number(p.id)));
            if (filtered.length) return filtered;
            // API returned wrong items (mock fallback ignores include) — go to local mock
        } catch { /* fall through to mock */ }

        return this._fromMock(ids);
    }

    /** Filter mock products strictly by wishlist IDs */
    static async _fromMock(ids) {
        try {
            const all = await ProductService.getProducts({ per_page: 100 });
            // Strict filter: only products whose numeric ID is in the wishlist
            return all.filter(p => ids.includes(Number(p.id)));
        } catch {
            return [];
        }
    }
}
