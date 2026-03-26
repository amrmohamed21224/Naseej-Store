import CONFIG from './config.js';

/**
 * WooCommerce REST API Client
 * Wraps native fetch calls with authentication and error handling
 */
class WooAPI {
    constructor() {
        this.baseUrl = CONFIG.WOO_API_URL;
        // Basic Auth encoded credentials
        this.authHeader = 'Basic ' + btoa(`${CONFIG.CONSUMER_KEY}:${CONFIG.CONSUMER_SECRET}`);
    }

    async request(endpoint, method = 'GET', body = null) {
        const url = `${this.baseUrl}${endpoint}`;
        
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': this.authHeader
            }
        };

        if (body) {
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(url, options);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `حدث خطأ في الاتصال بالخادم: ${response.status}`);
            }
            
            return await response.json();
            
        } catch (error) {
            console.error(`🚨 WooCommerce API Error [${method} ${endpoint}]:`, error);
            document.dispatchEvent(new CustomEvent('api-error', { detail: error.message }));
            throw error; 
        }
    }

    // --- Products ---

    async getProducts(params = {}) {
        const queryParams = new URLSearchParams(params).toString();
        const endpoint = `/products${queryParams ? '?' + queryParams : ''}`;
        return await this.request(endpoint);
    }

    async getProduct(id) {
        return await this.request(`/products/${id}`);
    }

    async getCategories() {
        return await this.request(`/products/categories`);
    }

    // --- Orders ---

    async createOrder(orderData) {
        return await this.request('/orders', 'POST', orderData);
    }

    async getOrder(id) {
        return await this.request(`/orders/${id}`);
    }
}

const api = new WooAPI();
export default api;
