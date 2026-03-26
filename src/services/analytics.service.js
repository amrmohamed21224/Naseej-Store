/**
 * Analytics & Tracking Service Layer
 * File: src/services/analytics.service.js
 */
import { appStore } from '../core/AppState.js';

export default class AnalyticsService {
    
    /**
     * Tracks page views for SPA Routing
     */
    static trackPageView(path) {
        // e.g., window.gtag('config', 'G-XXXXXXXX', { page_path: path });
        console.log(`[Analytics] Page viewed: ${path}`);
    }

    /**
     * Generic structured event tracking
     */
    static trackEvent(category, action, label = null, value = null) {
        console.log(`[Analytics] Event [${category}]: ${action}`, { label, value });
    }

    /**
     * Commerce specific tracking
     */
    static trackAddToCart(product) {
        this.trackEvent('Ecommerce', 'Add To Cart', product.name, product.price);
    }

    static trackCheckoutStarted(cartSummary) {
        this.trackEvent('Ecommerce', 'Begin Checkout', 'Cart Total', cartSummary.total);
    }

    /**
     * Starts a mock real-time social proof notification engine.
     * Returns the interval ID so callers can stop it on teardown.
     *
     * @returns {number} intervalId — pass to stopSocialProof() to clear
     */
    static startSocialProofEngine() {
        const names   = ['سارة', 'أحمد', 'محمد', 'دينا', 'عمر', 'نور'];
        const actions = ['قام بشراء', 'أضاف للسلة', 'يتصفح الان'];

        const id = setInterval(() => {
            const name   = names[Math.floor(Math.random() * names.length)];
            const action = actions[Math.floor(Math.random() * actions.length)];

            appStore.dispatch('PUSH_NOTIFICATION', {
                id:       Date.now(),
                type:     'social_proof',
                message:  `${name} ${action} منتجاً متميزاً!`,
                duration: 5000,
            });
        }, 45_000);

        return id;
    }

    /** Stop a running social proof engine using its interval ID. */
    static stopSocialProof(intervalId) {
        clearInterval(intervalId);
    }
}
