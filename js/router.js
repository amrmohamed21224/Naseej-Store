/**
 * Vanilla JS SPA Router
 * Uses the History API to navigate without full page reloads
 */
export default class Router {
    constructor(container) {
        this.container = container;
        this.routes = {
            '/': '/pages/index.html',
            '/products': '/pages/products.html',
            '/product-detail': '/pages/product-detail.html',
            '/cart': '/pages/cart.html',
            '/checkout': '/pages/checkout.html',
            '/wishlist': '/pages/wishlist.html',
            '/order-tracking': '/pages/order-tracking.html',
            '/outfit-builder': '/pages/outfit-builder.html'
        };
        
        window.addEventListener('popstate', () => {
            this.handleRoute(window.location.pathname);
        });
    }

    init() {
        const currentPath = window.location.pathname === '/' || window.location.pathname.endsWith('index.html') 
            ? '/' 
            : window.location.pathname;
        this.handleRoute(currentPath);
    }

    navigateTo(url) {
        window.history.pushState(null, null, url);
        const path = new URL(url, window.location.origin).pathname;
        this.handleRoute(path);
    }

    async handleRoute(path) {
        // Show skeleton loader
        this.container.innerHTML = '<div class="skeleton-page-loader">جاري التحميل...</div>';
        
        // Normalize path
        let routeTemplate = this.routes[path];
        if (!routeTemplate) {
            routeTemplate = this.routes['/']; 
        }

        try {
            // Adjust template path if served locally via file:// instead of a server
            const basePath = window.location.origin.includes('file://') ? '.' : '';
            const fetchUrl = `${basePath}${routeTemplate}`;
            
            const response = await fetch(fetchUrl);
            if (!response.ok) throw new Error('Page not found');
            
            const html = await response.text();
            this.container.innerHTML = html;
            
            this.initPageScripts(path);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
        } catch (error) {
            console.error('Routing Error:', error);
            this.container.innerHTML = `
                <div class="error-container">
                    <h2>عذراً، حدث خطأ</h2>
                    <p>الصفحة التي تبحث عنها غير موجودة أو لم يتم تحميلها بعد.</p>
                    <a href="/" data-link class="btn btn-primary">العودة للرئيسية</a>
                </div>
            `;
        }
    }

    initPageScripts(path) {
        // Will dynamically initialize scripts based on the page loaded
        console.log(`[Router] Initializing scripts for ${path}`);
    }
}
