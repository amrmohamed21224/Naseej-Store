import CONFIG from './config.js';
import Router from './router.js';
import { initCartCount } from './cart.js';
import { initLoyaltyDisplay } from './loyalty.js';
import { initThemeToggle, applyTheme } from '../components/header.js';
import { initSocialProof } from './notifications.js';

/**
 * Main Application Bootstrapper
 */
class App {
    constructor() {
        this.appContainer = document.getElementById('app-container');
        this.router = new Router(this.appContainer);
    }

    async init() {
        console.log('🛍️ بدء تشغيل المتجر...');
        
        applyTheme();
        await this.loadGlobalComponents();
        
        this.router.init();

        try {
            initCartCount();
            initLoyaltyDisplay();
            initSocialProof();
        } catch (e) {
            console.warn('تخطي تهيئة بعض الوحدات - لم يتم إنشاؤها بالكامل بعد', e);
        }
        
        this.setupGlobalEvents();
    }

    async loadGlobalComponents() {
        try {
            const [headerModule, footerModule, chatbotModule] = await Promise.all([
                import('../components/header.js').catch(() => null),
                import('../components/footer.js').catch(() => null),
                import('../components/chatbot-widget.js').catch(() => null)
            ]);

            if(headerModule) document.getElementById('header-container').innerHTML = headerModule.default();
            if(footerModule) document.getElementById('footer-container').innerHTML = footerModule.default();
            if(chatbotModule) document.getElementById('chatbot-widget-container').innerHTML = chatbotModule.default();
            
            if(headerModule) initThemeToggle();
        } catch (error) {
            console.error('Failed to load global components:', error);
        }
    }

    setupGlobalEvents() {
        // Delegated listener for all SPA router links
        document.body.addEventListener('click', (e) => {
            if (e.target.matches('[data-link]')) {
                e.preventDefault();
                this.router.navigateTo(e.target.href);
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
});
