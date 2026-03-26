import CONFIG from '../js/config.js';

/**
 * Reusable Product Card Component
 * @param {Object} product - WooCommerce product object mapping
 */
export default function ProductCard(product) {
    const { 
        id, 
        name, 
        price, 
        regular_price,
        images, 
        categories,
        on_sale,
        stock_quantity,
        stock_status
    } = product;

    const imageUrl = images && images.length > 0 ? images[0].src : '/placeholder.jpg';
    const categoryName = categories && categories.length > 0 ? categories[0].name : 'غير محدد';
    
    // Formatting price with Currency Symbol
    const renderPrice = () => {
        if (!price && !regular_price) return `<span class="product-price">غير متوفر</span>`;
        
        if (on_sale && regular_price) {
            return `
                <span class="product-price">
                    <span class="en-num">${price}</span> ${CONFIG.CURRENCY_SYMBOL}
                    <span class="price-regular en-num">${regular_price}</span>
                </span>
            `;
        }
        return `
            <span class="product-price">
                <span class="en-num">${price}</span> ${CONFIG.CURRENCY_SYMBOL}
            </span>
        `;
    };

    // Stock Warnings
    let stockBadge = '';
    if (stock_status === 'outofstock') {
        stockBadge = '<span class="badge-sale" style="background:var(--clr-text-muted)">نفذت الكمية</span>';
    } else if (on_sale) {
        stockBadge = '<span class="badge-sale">تخفيض!</span>';
    }

    // "Only X left" Dynamic Stock Warning
    let stockWarningText = '';
    if (stock_quantity && stock_quantity < 5 && stock_status === 'instock') {
        stockWarningText = `<div style="color:var(--clr-error); font-size:var(--text-xs); margin-top:var(--space-2); font-weight:bold;">متبقي ${stock_quantity} قطع فقط!</div>`;
    }

    return `
        <article class="product-card" data-id="${id}">
            ${stockBadge}
            
            <a href="/product-detail?id=${id}" data-link class="product-image">
                <!-- Lazy loaded image mapping -->
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 3 4'%3E%3C/svg%3E" 
                     data-src="${imageUrl}" 
                     alt="${name}" 
                     class="lazyload"
                     style="background-color: var(--clr-border);">
            </a>
            
            <div class="product-details">
                <div class="product-category">${categoryName}</div>
                <h3 class="product-title">
                    <a href="/product-detail?id=${id}" data-link>${name}</a>
                </h3>
                
                ${renderPrice()}
                ${stockWarningText}
            </div>

            <div class="product-actions">
                <button class="btn btn-outline w-full add-to-cart-btn" data-id="${id}" ${stock_status === 'outofstock' ? 'disabled' : ''}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="width:18px;height:18px">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    أضف للسلة
                </button>
                <button class="icon-btn add-to-wishlist-btn" data-id="${id}" aria-label="إضافة للمفضلة">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                    </svg>
                </button>
            </div>
        </article>
    `;
}

/**
 * Lazy loading initialization logic to be called globally
 */
export function initLazyLoading() {
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.classList.remove('lazyload');
                    img.classList.add('loaded');
                    observer.unobserve(img);
                }
            });
        });

        const images = document.querySelectorAll('img.lazyload');
        images.forEach(img => imageObserver.observe(img));
    } else {
        // Fallback for older browsers
        const images = document.querySelectorAll('img.lazyload');
        images.forEach(img => {
            img.src = img.dataset.src;
        });
    }
}
