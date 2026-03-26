/**
 * home.js — Page script for pages/index.html
 * File: src/pages/home.js
 */
import ProductService  from '../services/product.service.js';
import CartService     from '../services/cart.service.js';
import WishlistService from '../services/wishlist.service.js';
import { initSocialProof } from '../components/social-proof.js';

// Start live activity notifications
initSocialProof({ startAfter: 3500, minDelay: 5000, maxDelay: 12000 });

// ── Inject double-tap CSS once ─────────────────────────────────────────────
(function injectDTCSS() {
    if (document.getElementById('dt-css')) return;
    const s = document.createElement('style');
    s.id = 'dt-css';
    s.textContent = `
    /* Double-tap hint overlay */
    .dt-hint {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: .4rem;
        background: rgba(0,0,0,.38);
        backdrop-filter: blur(3px);
        -webkit-backdrop-filter: blur(3px);
        opacity: 0;
        transition: opacity .35s ease;
        pointer-events: none;
        z-index: 4;
        border-radius: inherit;
    }
    .product-image:hover .dt-hint { opacity: 1; }
    .dt-hint-icon {
        font-size: 2.2rem;
        animation: dt-pulse 1.4s ease-in-out infinite;
        filter: drop-shadow(0 2px 8px rgba(0,0,0,.4));
    }
    .dt-hint-label {
        color: #fff;
        font-size: .75rem;
        font-weight: 700;
        letter-spacing: .04em;
        background: rgba(0,0,0,.35);
        padding: .2rem .75rem;
        border-radius: 999px;
        backdrop-filter: blur(4px);
    }
    @keyframes dt-pulse {
        0%, 100% { transform: scale(1);    opacity: 1; }
        50%       { transform: scale(1.18); opacity: .8; }
    }

    /* Big heart burst on double-tap */
    .dt-burst {
        position: absolute;
        top: 50%; left: 50%;
        transform: translate(-50%, -50%) scale(0);
        font-size: 5rem;
        z-index: 10;
        pointer-events: none;
        animation: dt-burst .65s cubic-bezier(.34,1.56,.64,1) forwards;
        filter: drop-shadow(0 4px 16px rgba(239,68,68,.5));
    }
    @keyframes dt-burst {
        0%   { transform: translate(-50%,-50%) scale(0); opacity: 1; }
        60%  { transform: translate(-50%,-50%) scale(1.3); opacity: 1; }
        100% { transform: translate(-50%,-50%) scale(1.05); opacity: 0; }
    }

    /* Floating "تمت الإضافة" label */
    .dt-label-pop {
        position: absolute;
        top: 12%;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #ef4444, #ec4899);
        color: #fff;
        font-size: .8rem;
        font-weight: 800;
        padding: .4rem 1.1rem;
        border-radius: 999px;
        z-index: 11;
        pointer-events: none;
        animation: dt-label .9s ease forwards;
        box-shadow: 0 4px 16px rgba(239,68,68,.4);
        white-space: nowrap;
    }
    @keyframes dt-label {
        0%   { opacity: 0; transform: translateX(-50%) translateY(8px) scale(.85); }
        30%  { opacity: 1; transform: translateX(-50%) translateY(0)    scale(1); }
        70%  { opacity: 1; }
        100% { opacity: 0; transform: translateX(-50%) translateY(-12px) scale(.9); }
    }

    /* Wishlist heart glow when active — card corner */
    .wishlist-toggle.active {
        background: #fee2e2 !important;
        color: #ef4444 !important;
    }
    `;
    document.head.appendChild(s);
})();

(async function initHome() {
    const grid = document.getElementById('home-grid');
    if (!grid) return;

    try {
        const products = await ProductService.getProducts({ per_page: 4, orderby: 'popularity' });

        if (!products.length) {
            grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--clr-text-muted);padding:3rem;">
                لا توجد منتجات متاحة حالياً</p>`;
            return;
        }

        grid.innerHTML = products.map(p => _card(p)).join('');
        _bindCardActions(grid, products);

    } catch (err) {
        console.error('[home]', err);
        grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--clr-error);padding:3rem;">
            تعذّر تحميل المنتجات.</p>`;
    }
})();

// ── Card template ──────────────────────────────────────────────────────
function _card(p) {
    const priceHTML = p.salePrice
        ? `<span class="price-regular">${p.regularPrice.toFixed(0)} ج.م</span>
           <span class="price-sale">${p.salePrice.toFixed(0)} ج.م</span>`
        : `<span class="price-main">${(p.price || 0).toFixed(0)} ج.م</span>`;

    return `
    <article class="product-card" data-id="${p.id}" tabindex="0" role="button"
             aria-label="عرض تفاصيل ${p.name}">
        <div class="product-image">
            ${p.onSale ? `<span class="badge-sale">خصم</span>` : ''}
            <img src="${p.image}"
                 alt="${p.name}"
                 loading="eager"
                 onerror="this.src='https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400&auto=format&fit=crop'"
                 style="width:100%;height:100%;object-fit:cover;">

            <!-- Instagram-style double-tap hint (no wishlist btn) -->
            <div class="dt-hint">
                <span class="dt-hint-icon">❤️</span>
                <span class="dt-hint-label">اضغط مرتين للإضافة للمفضلة</span>
            </div>

            <!-- Quick-add overlay -->
            <div class="product-quick-overlay">
                <div class="quick-sizes">
                    ${['S','M','L','XL'].map(s =>
                        `<button class="quick-size-btn" data-size="${s}">${s}</button>`
                    ).join('')}
                </div>
                <button class="quick-add-btn btn" data-id="${p.id}"
                        style="background:rgba(255,255,255,.15);backdrop-filter:blur(8px);color:#fff;
                               border:1px solid rgba(255,255,255,.3);border-radius:8px;
                               width:100%;padding:.5rem;font-weight:600;font-size:.85rem;">
                    + أضف للسلة
                </button>
            </div>
        </div>
        <div class="product-details">
            <p class="product-category">${p.categories[0]?.name ?? ''}</p>
            <h3 class="product-title">${p.name}</h3>
            <div class="product-price">${priceHTML}</div>
        </div>
    </article>`;
}

// ── Actions ────────────────────────────────────────────────────────────
function _bindCardActions(grid, products) {
    const HINT_KEY = 'dt_hint_shown';
    const hintAlreadyShown = !!localStorage.getItem(HINT_KEY);

    // Hide hint permanently once user has used it once
    function markHintUsed() {
        localStorage.setItem(HINT_KEY, '1');
        // Hide all dt-hint overlays on page so they never show again
        grid.querySelectorAll('.dt-hint').forEach(h => {
            h.style.display = 'none';
        });
    }
    // If already shown before, hide all hints immediately
    if (hintAlreadyShown) {
        // Defer to after render
        requestAnimationFrame(() => {
            grid.querySelectorAll('.dt-hint').forEach(h => h.style.display = 'none');
        });
    }

    // Navigate → product page (single click only, NOT double-click)
    grid.querySelectorAll('.product-card').forEach(card => {
        let clickTimer = null;

        card.addEventListener('click', (e) => {
            if (e.target.closest('.quick-add-btn,.quick-size-btn')) return;
            // If this is part of a double-click, skip navigation
            if (clickTimer) return;
            clickTimer = setTimeout(() => {
                clickTimer = null;
                window.location.href = `/pages/product.html?id=${card.dataset.id}`;
            }, 250); // wait 250ms — if dblclick fires, timer is cancelled
        });

        card.addEventListener('dblclick', (e) => {
            // Cancel the pending single-click navigation
            if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
        });

        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.target.closest('.quick-add-btn,.quick-size-btn'))
                window.location.href = `/pages/product.html?id=${card.dataset.id}`;
        });
    });

    // ── Double-tap / double-click to wishlist (Instagram style) ──────────
    grid.querySelectorAll('.product-image').forEach(imgWrap => {
        const card = imgWrap.closest('.product-card');
        const id   = parseInt(card.dataset.id);
        let lastTap = 0;

        function triggerWishlist() {
            markHintUsed();
            const nowIn = WishlistService.isInWishlist(id);

            if (!nowIn) {
                WishlistService.toggleWishlist(id);

                // Big heart burst
                const burst = document.createElement('span');
                burst.className = 'dt-burst';
                burst.textContent = '❤️';
                imgWrap.appendChild(burst);
                setTimeout(() => burst.remove(), 700);

                // Floating label
                const label = document.createElement('span');
                label.className = 'dt-label-pop';
                label.textContent = '❤️ تمت الإضافة للمفضلة';
                imgWrap.appendChild(label);
                setTimeout(() => label.remove(), 950);
            } else {
                const label = document.createElement('span');
                label.className = 'dt-label-pop';
                label.textContent = '✓ موجود بالفعل في المفضلة';
                label.style.background = 'linear-gradient(135deg, #6366f1, #8b5cf6)';
                imgWrap.appendChild(label);
                setTimeout(() => label.remove(), 950);
            }
        }

        // Desktop double-click
        imgWrap.addEventListener('dblclick', (e) => {
            if (e.target.closest('.quick-add-btn,.quick-size-btn')) return;
            e.stopPropagation();
            triggerWishlist();
        });

        // Mobile double-tap (within 300ms)
        imgWrap.addEventListener('touchend', (e) => {
            if (e.target.closest('.quick-add-btn,.quick-size-btn')) return;
            const now = Date.now();
            if (now - lastTap < 300) {
                e.preventDefault();
                triggerWishlist();
            }
            lastTap = now;
        }, { passive: false });
    });

    // Quick add to cart
    grid.querySelectorAll('.quick-add-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const product = products.find(p => String(p.id) === btn.dataset.id);
            if (!product) return;
            const sizeBtn = btn.closest('.product-quick-overlay')?.querySelector('.quick-size-btn.active');
            const size    = sizeBtn?.dataset.size ?? 'M';
            const orig    = btn.textContent;
            btn.disabled  = true;
            try {
                CartService.addToCart(product, 1, size);
                btn.textContent = '✅ تم الإضافة';
            } catch {
                btn.textContent = 'نفذ من المخزون';
            } finally {
                setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1800);
            }
        });
    });

    // Size toggle
    grid.querySelectorAll('.quick-size-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            btn.closest('.quick-sizes')?.querySelectorAll('.quick-size-btn')
               .forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
}


