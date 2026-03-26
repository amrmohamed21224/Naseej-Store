/**
 * wishlist.js — Page script for wishlist.html
 * File: src/pages/wishlist.js
 */
import WishlistService from '../services/wishlist.service.js';
import CartService     from '../services/cart.service.js';
import { appStore }    from '../core/AppState.js';
import { initLazyImages } from '../utils/lazyImage.js';

const root = document.getElementById('wishlist-root');

// ── Render ──────────────────────────────────────────────────────────────────
async function render() {
    // Show skeletons
    root.innerHTML = `
    <div class="product-grid">
        ${[1,2,3].map(() => `
        <div class="skeleton-card">
            <div class="skeleton-img"></div>
            <div style="padding:1rem;display:flex;flex-direction:column;gap:.5rem;">
                <div class="skeleton-title"></div>
                <div class="skeleton-text short"></div>
            </div>
        </div>`).join('')}
    </div>`;

    // Read IDs from state — source of truth
    const ids = appStore.state.wishlist.map(Number);

    if (!ids.length) {
        _renderEmpty();
        return;
    }

    let products = [];
    try {
        products = await WishlistService.getWishlistProducts();
        // Extra safety — always filter to what's actually in state
        products = products.filter(p => ids.includes(Number(p.id)));
    } catch {
        products = [];
    }

    if (!products.length) {
        _renderEmpty();
        return;
    }

    root.innerHTML = `<div class="product-grid" id="wl-grid">${products.map(p => _card(p)).join('')}</div>`;
    initLazyImages(root);
    _bindActions(products);
}

function _renderEmpty() {
    root.innerHTML = `
    <div style="text-align:center;padding:5rem 1rem;">
        <div style="font-size:5rem;margin-bottom:1rem;">❤️</div>
        <h2 style="margin-bottom:.5rem;">قائمة المفضلة فارغة</h2>
        <p style="color:var(--clr-text-muted);margin-bottom:2rem;">احفظ المنتجات التي تعجبك وارجع إليها متى شئت</p>
        <a href="/pages/catalog.html" class="btn btn-primary btn-lg">تسوق الآن</a>
    </div>`;
}

// ── Card template ─────────────────────────────────────────────────────────
function _card(p) {
    const price = p.salePrice
        ? `<span class="price-regular">${p.regularPrice} ج.م</span>
           <span class="price-sale">${p.salePrice} ج.م</span>`
        : `<span class="price-main">${p.price} ج.م</span>`;

    return `
    <article class="product-card" data-id="${p.id}" style="cursor:pointer;">
        <div class="product-image">
            <img class="lazy" src="/assets/images/placeholder.svg"
                 data-src="${p.image}" alt="${p.name}">
            <button class="wishlist-toggle active" data-id="${p.id}" aria-label="إزالة من المفضلة">
                <span class="heart">❤️</span>
            </button>
        </div>
        <div class="product-details">
            <p class="product-category">${p.categories[0]?.name ?? ''}</p>
            <h3 class="product-title">${p.name}</h3>
            <div class="product-price">${price}</div>
            <button class="add-cart-btn btn btn-outline btn-sm"
                    data-id="${p.id}"
                    style="margin-top:.75rem;width:100%;">
                🛒 أضف للسلة
            </button>
        </div>
    </article>`;
}

// ── Actions ───────────────────────────────────────────────────────────────
function _bindActions(products) {
    // Card click → product page
    root.querySelectorAll('.product-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('.wishlist-toggle,.add-cart-btn')) return;
            window.location.href = `/pages/product.html?id=${card.dataset.id}`;
        });
    });

    // Remove from wishlist — animate card out, remove from DOM directly (no full re-render)
    root.querySelectorAll('.wishlist-toggle').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id   = Number(btn.dataset.id);
            const card = btn.closest('.product-card');

            // Animate out
            card.style.transition = 'transform .3s ease, opacity .3s ease';
            card.style.transform  = 'scale(.88) translateY(8px)';
            card.style.opacity    = '0';

            setTimeout(() => {
                // 1. Remove from state (this does NOT trigger re-render — we handle DOM directly)
                WishlistService.toggleWishlist(id);
                // 2. Remove card from DOM
                card.remove();
                // 3. If grid is empty now, show empty state
                const grid = document.getElementById('wl-grid');
                if (grid && grid.children.length === 0) _renderEmpty();
            }, 300);
        });
    });

    // Add to cart
    root.querySelectorAll('.add-cart-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const product = products.find(p => String(p.id) === btn.dataset.id);
            if (!product) return;
            try {
                btn.disabled    = true;
                btn.textContent = 'جارِ الإضافة...';
                await CartService.addToCart(product, 1, 'M');
                btn.textContent = '✅ تمت الإضافة';
                setTimeout(() => {
                    btn.disabled    = false;
                    btn.textContent = '🛒 أضف للسلة';
                }, 1800);
            } catch {
                btn.textContent = 'نفذ من المخزون';
                btn.disabled    = false;
            }
        });
    });
}

// ── Init ─────────────────────────────────────────────────────────────────
render();

// Only re-render from *other tabs* — not from this tab's own toggle
// (this tab handles DOM itself in _bindActions to avoid flicker)
let _ignoreNextChange = false;
WishlistService.onToggle = () => { _ignoreNextChange = true; };

appStore.subscribe('wishlist', () => {
    if (_ignoreNextChange) { _ignoreNextChange = false; return; }
    render(); // Only triggered by another tab
});
