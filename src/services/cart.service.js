/**
 * Cart Service Layer (Business Logic)
 * File: src/services/cart.service.js
 */
import { appStore } from '../core/AppState.js';
import { ENV }      from '../config/env.js';

export default class CartService {
    /**
     * Adds a product to the cart with business rules validation
     */
    static addToCart(product, quantity = 1, size = 'M') {
        if (!product?.id) return false;

        // Business Rule: Cannot add out-of-stock items
        if (product.inStock === false) {
            throw new Error('عذراً، هذا المنتج نفذ من المخزون.');
        }

        const payload = {
            product_id:   product.id,
            variation_id: null, // WooCommerce standard for simple products
            name:         product.name,
            price:        parseFloat(product.price) || 0,
            image:        product.image ?? '/assets/images/placeholder.svg',
            size:         size,
            quantity:     Math.max(1, parseInt(quantity, 10)),
        };

        appStore.dispatch('ADD_TO_CART', payload);
        return true;
    }

    static updateQuantity(index, newQuantity) {
        if (newQuantity < 1) return this.removeFromCart(index);
        appStore.dispatch('UPDATE_CART_ITEM', {
            index,
            quantity: Math.max(1, parseInt(newQuantity, 10)),
        });
    }

    static removeFromCart(index) {
        appStore.dispatch('REMOVE_FROM_CART', index);
    }

    static clearCart() {
        appStore.dispatch('CLEAR_CART');
    }

    /**
     * Returns derived cart summary with all pricing calculations.
     * Single source of truth for cart totals — used by cart page, checkout, and header badge.
     */
    static getCartSummary() {
        const cart      = appStore.state.cart ?? [];
        const threshold = ENV.FREE_SHIPPING_THRESHOLD ?? 1000;

        let subtotal   = 0;
        let totalItems = 0;

        for (const item of cart) {
            subtotal   += (parseFloat(item.price) || 0) * (item.quantity || 1);
            totalItems += item.quantity || 1;
        }

        const shippingCost = subtotal >= threshold ? 0 : 50;
        const total        = subtotal + shippingCost;

        return {
            items:               cart,
            totalItems,
            subtotal,
            shippingCost,
            shippingFreeThreshold: threshold,
            amountToFreeShipping:  Math.max(0, threshold - subtotal),
            total,
        };
    }
}
