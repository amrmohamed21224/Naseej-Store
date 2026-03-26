/**
 * order.service.js — WooCommerce Order Service
 * File: src/services/order.service.js
 */
import ApiClient from '../api/ApiClient.js';
import CartService from './cart.service.js';
import { ENV } from '../config/env.js';

export default class OrderService {
    /**
     * Create an order in WooCommerce format.
     * Follows the format of the WooCommerce REST API POST /wp-json/wc/v3/orders
     */
    static async createOrder(orderData) {
        // Fallback to mock data if API is not fully configured
        if (ENV.USE_MOCK_DATA || ENV.API_BASE_URL.includes('your-store.com')) {
            console.log('[OrderService] Mock mode: Creating fake order', orderData);
            await new Promise(r => setTimeout(r, 1500));
            
            CartService.clearCart(); // Clear local cart on success
            
            return {
                id: Math.floor(Math.random() * 90000) + 10000,
                status: 'processing',
                date_created: new Date().toISOString(),
                total: '0.00', // Usually calculated dynamically
                message: 'Mock Order successful'
            };
        }

        try {
            // Standardize WooCommerce payload
            const payload = {
                payment_method: orderData.payment_method || 'cod',
                payment_method_title: orderData.payment_method_title || 'Cash on Delivery',
                set_paid: false,
                billing: orderData.billing || {},
                shipping: orderData.shipping || orderData.billing || {},
                line_items: orderData.line_items.map(item => ({
                    product_id: item.product_id,
                    quantity: item.quantity,
                    variation_id: item.variation_id || undefined
                }))
            };

            const response = await ApiClient.post('/orders', payload);
            
            if (response && response.id) {
                CartService.clearCart();
            }
            return response;

        } catch (error) {
            console.error('[OrderService] Failed to create order:', error);
            throw new Error('فشل تسجيل الطلب، يرجى المحاولة لاحقاً.');
        }
    }
}
