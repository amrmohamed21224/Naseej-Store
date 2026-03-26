/**
 * product.js — Page script for product.html
 * File: src/pages/product.js
 */
import ProductService    from '../services/product.service.js';
import CartService       from '../services/cart.service.js';
import WishlistService   from '../services/wishlist.service.js';
import { RecommendationService } from '../features/recommendation/RecommendationService.js';
import RelatedProductsComponent   from '../features/recommendation/RelatedProductsComponent.js';
import BundleSuggestionsComponent from '../features/recommendation/BundleSuggestionsComponent.js';
import OutfitSuggestionsComponent from '../features/recommendation/OutfitSuggestionsComponent.js';
import { initLazyImages } from '../utils/lazyImage.js';
import { idle }           from '../utils/performance.js';
import { initSocialProof } from '../components/social-proof.js';

// Live activity notifications
initSocialProof({ startAfter: 5000, minDelay: 6000, maxDelay: 15000 });

const id = new URLSearchParams(window.location.search).get('id');

(async function initProduct() {
    if (!id) { _renderError('لم يتم تحديد المنتج.'); return; }

    try {
        const product = await ProductService.getProductById(id);
        document.title = `${product.name} | نسيج`;

        // Update meta description
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) metaDesc.content = product.description || product.name;

        _renderProduct(product);
        RecommendationService.trackView(product);

        // Mount recommendations after idle
        idle(() => _mountRecommendations(product), 1500);

    } catch (err) {
        console.error('[product.js] Failed to load product:', err);
        _renderError('المنتج غير موجود أو غير متاح حالياً.');
    }
})();

// ── Render ─────────────────────────────────────────────────────────────
function _renderProduct(p) {
    const root = document.getElementById('product-page');
    if (!root) return;

    const price = p.salePrice
        ? `<span class="price-regular" style="font-size:1rem;">${p.regularPrice} ج.م</span>
           <span class="price-sale" style="font-size:1.8rem;">${p.salePrice} ج.م</span>`
        : `<span class="price-main" style="font-size:1.8rem;">${p.price} ج.م</span>`;

    root.innerHTML = `
    <nav aria-label="مسار التنقل" style="margin-bottom:1.5rem;font-size:.85rem;color:var(--clr-text-muted);">
        <a href="/pages/index.html">الرئيسية</a>
        <span style="margin-inline:.5rem;">›</span>
        <a href="/pages/catalog.html">المنتجات</a>
        <span style="margin-inline:.5rem;">›</span>
        <span style="color:var(--clr-text-main);">${p.name}</span>
    </nav>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:3rem;align-items:start;" id="product-layout">
        <!-- Gallery -->
        <div>
            <div style="aspect-ratio:3/4;border-radius:var(--radius-xl);overflow:hidden;background:var(--clr-surface-2);position:relative;">
                <img id="main-img" class="lazy" src="/assets/images/placeholder.svg"
                     data-src="${p.image}" alt="${p.name}"
                     style="width:100%;height:100%;object-fit:cover;transition:opacity .3s ease;">
                
                <!-- ⭐ Double click hint -->
                <div style="position:absolute;bottom:15px;left:50%;transform:translateX(-50%);
                            background:rgba(0,0,0,0.65);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
                            padding:8px 16px;border-radius:999px;color:#fff;
                            font-size:0.75rem;font-weight:700;display:flex;align-items:center;gap:6px;
                            pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.2);">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#ef4444;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                    <span>اضغط مرتين للإضافة للمفضلة</span>
                </div>
            </div>
        </div>

        <!-- Info -->
        <div style="display:flex;flex-direction:column;gap:1.25rem;padding-top:.5rem;">
            <div>
                <p style="font-size:.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;
                           color:var(--clr-accent);margin:0 0 .4rem;">
                    ${p.categories[0]?.name ?? ''}
                    ${p.onSale ? '<span style="background:var(--clr-error);color:#fff;border-radius:999px;padding:2px 8px;font-size:.65rem;margin-inline-start:.5rem;">خصم</span>' : ''}
                </p>
                <h1 style="font-size:1.7rem;margin:0 0 .5rem;line-height:1.2;">${p.name}</h1>
                <p style="color:var(--clr-text-muted);font-size:.9rem;line-height:1.7;margin:0;">
                    ${p.description || 'منتج من نسيج'}</p>
            </div>

            <!-- Price -->
            <div class="product-price" style="gap:.75rem;font-family:var(--font-en);">${price}</div>

            <!-- Size Selector -->
            <div>
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.75rem;flex-wrap:wrap;gap:.5rem;">
                    <p style="font-weight:700;font-size:.88rem;margin:0;">اختر المقاس:</p>

                    <!-- ✨ Animated Size Advisor Badge -->
                    <button id="size-advisor-btn" class="size-advisor-badge" type="button" aria-label="دليل المقاسات الذكي">
                        <span class="sab-pulse"></span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="2" y="9" width="20" height="6" rx="2"/>
                            <line x1="6" y1="9" x2="6" y2="12"/>
                            <line x1="10" y1="9" x2="10" y2="12"/>
                            <line x1="14" y1="9" x2="14" y2="12"/>
                            <line x1="18" y1="9" x2="18" y2="12"/>
                        </svg>
                        <span>دليل المقاسات الذكي</span>
                        <span class="sab-new">جديد</span>
                    </button>
                </div>

                <div style="display:flex;gap:.5rem;flex-wrap:wrap;" id="size-btns">
                    ${['S','M','L','XL','XXL'].map((s,i) => `
                    <button class="size-btn${i===1?' active':''}" data-size="${s}"
                            style="min-width:48px;height:48px;border-radius:var(--radius-md);
                                   border:1.5px solid ${i===1?'var(--clr-accent)':'var(--clr-border)'};
                                   background:${i===1?'var(--clr-accent)':'transparent'};
                                   color:${i===1?'#fff':'var(--clr-text-main)'};
                                   font-weight:700;font-family:var(--font-en);cursor:pointer;
                                   transition:all .15s ease;">${s}</button>`).join('')}
                </div>
            </div>

            <!-- Size Advisor Panel -->
            <div id="size-advisor-modal"
                 style="display:none;margin-top:1rem;background:var(--clr-surface-2);
                        border-radius:var(--radius-lg);padding:1.25rem;
                        border:1px solid color-mix(in srgb,var(--clr-accent) 40%,var(--clr-border));
                        box-shadow:0 4px 16px var(--accent-glow);">
                <div style="display:flex;align-items:center;gap:.5rem;margin-bottom:.75rem;">
                    <span style="font-size:1.2rem;">📏</span>
                    <p style="margin:0;font-weight:700;font-size:.9rem;">أدخل قياساتك للحصول على المقاس الأنسب:</p>
                </div>
                <div style="display:flex;gap:.5rem;margin-bottom:.75rem;">
                    <input type="number" id="sa-height" placeholder="الطول (سم)"
                           style="flex:1;padding:.6rem .8rem;border-radius:var(--radius-md);
                                  border:1.5px solid var(--clr-border);background:var(--clr-surface);
                                  color:var(--clr-text-main);font-family:inherit;outline:none;">
                    <input type="number" id="sa-weight" placeholder="الوزن (كجم)"
                           style="flex:1;padding:.6rem .8rem;border-radius:var(--radius-md);
                                  border:1.5px solid var(--clr-border);background:var(--clr-surface);
                                  color:var(--clr-text-main);font-family:inherit;outline:none;">
                </div>
                <button id="sa-calc-btn" class="btn btn-primary btn-sm" style="width:100%;justify-content:center;">
                    احسب مقاسي
                </button>
                <p id="sa-result" style="margin:.75rem 0 0;text-align:center;font-weight:700;color:var(--clr-accent);display:none;"></p>
            </div>

            <!-- Stock -->
            <div style="display:flex;align-items:center;gap:.5rem;font-size:.85rem;">
                ${p.inStock
                    ? `<span style="width:8px;height:8px;border-radius:50%;background:#22c55e;flex-shrink:0;"></span>
                       <span style="color:#22c55e;font-weight:600;">متوفر في المخزون</span>`
                    : `<span style="width:8px;height:8px;border-radius:50%;background:#ef4444;flex-shrink:0;"></span>
                       <span style="color:#ef4444;font-weight:600;">نفذ من المخزون</span>`
                }
            </div>

            <!-- Actions -->
            <div style="display:flex;gap:.75rem;flex-wrap:wrap;">
                <button id="add-cart-btn" class="btn btn-primary btn-lg"
                        style="flex:1;min-width:160px;"
                        ${!p.inStock ? 'disabled' : ''}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                    أضف للسلة
                </button>
            </div>

            <!-- Share -->
            <button id="share-btn" style="background:none;border:none;cursor:pointer;font-size:.85rem;
                                          color:var(--clr-text-muted);text-align:right;font-family:inherit;">
                ↗ شارك المنتج
            </button>

            <!-- Tags -->
            ${p.tags.length ? `
            <div style="display:flex;flex-wrap:wrap;gap:.4rem;padding-top:.25rem;">
                ${p.tags.map(t => `<span style="background:var(--clr-surface-2);border:1px solid var(--clr-border);
                    border-radius:999px;padding:.2rem .7rem;font-size:.75rem;">${t}</span>`).join('')}
            </div>` : ''}
        </div>
    </div>`;

    // Inject scoped styles once
    if (!document.getElementById('_product-page-style')) {
        const style = document.createElement('style');
        style.id = '_product-page-style';
        style.textContent = `
            /* ── Responsive product layout ── */
            @media(max-width:700px){
                #product-layout{ grid-template-columns:1fr!important; gap:1.5rem!important; }
            }

            /* ── Size Advisor Badge ── */
            .size-advisor-badge {
                position: relative;
                display: inline-flex;
                align-items: center;
                gap: .4rem;
                padding: .35rem .8rem .35rem .65rem;
                background: linear-gradient(135deg,
                    color-mix(in srgb,var(--clr-accent) 15%,transparent),
                    color-mix(in srgb,var(--clr-accent) 8%,transparent));
                border: 1.5px solid color-mix(in srgb,var(--clr-accent) 50%,transparent);
                border-radius: var(--radius-full);
                color: var(--clr-accent);
                font-family: inherit;
                font-size: .78rem;
                font-weight: 700;
                cursor: pointer;
                text-decoration: none;
                transition: all var(--t-fast);
                animation: sab-breathe 2.5s ease-in-out infinite;
                white-space: nowrap;
            }
            .size-advisor-badge:hover {
                background: color-mix(in srgb,var(--clr-accent) 20%,transparent);
                box-shadow: 0 0 0 3px var(--accent-glow);
                animation: none;
                transform: scale(1.04);
            }
            @keyframes sab-breathe {
                0%,100% { box-shadow: 0 0 0 0 var(--accent-glow); }
                50%      { box-shadow: 0 0 0 6px transparent; }
            }

            /* Pulsing dot */
            .sab-pulse {
                position: absolute;
                top: -.2rem;
                inset-inline-end: -.2rem;
                width: 7px;
                height: 7px;
                border-radius: 50%;
                background: var(--clr-accent);
            }
            .sab-pulse::before {
                content: '';
                position: absolute;
                inset: 0;
                border-radius: 50%;
                background: var(--clr-accent);
                animation: sab-ping 1.5s ease-out infinite;
            }
            @keyframes sab-ping {
                0%   { transform: scale(1); opacity: .9; }
                100% { transform: scale(2.8); opacity: 0; }
            }

            /* 'New' badge */
            .sab-new {
                font-size: 9px;
                font-weight: 800;
                padding: 1px 5px;
                border-radius: 999px;
                background: var(--clr-accent);
                color: #fff;
                letter-spacing: .03em;
                flex-shrink: 0;
            }
            [data-theme="dark"] .sab-new { color: #0a0a0a; }
        `;
        document.head.appendChild(style);
    }

    initLazyImages(root);
    _bindProductActions(p);
    _bindDoubleTapWishlist(p);
}

function _bindProductActions(p) {
    let selectedSize = 'M';

    // Size Advisor
    const saBtn   = document.getElementById('size-advisor-btn');
    const saModal = document.getElementById('size-advisor-modal');
    if (saBtn && saModal) {
        saBtn.addEventListener('click', () => {
            saModal.style.display = saModal.style.display === 'none' ? 'block' : 'none';
        });
        document.getElementById('sa-calc-btn')?.addEventListener('click', () => {
            const h = parseFloat(document.getElementById('sa-height')?.value);
            const w = parseFloat(document.getElementById('sa-weight')?.value);
            const res = document.getElementById('sa-result');
            if (!h || !w || !res) return;
            const bmi = w / (h / 100);
            let size = 'M';
            if (bmi < 45 && h < 165) size = 'S';
            else if (bmi >= 55 && bmi < 70 && h >= 160 && h < 180) size = 'M';
            else if (bmi >= 70 && bmi < 85 && h >= 170 && h < 190) size = 'L';
            else if (bmi >= 85 && bmi < 100 && h >= 175) size = 'XL';
            else if (bmi >= 100) size = 'XXL';
            res.textContent = `المقاس الأنسب لك هو: ${size}`;
            res.style.display = 'block';
            
            // Auto click the recommended size
            const sizeBtn = Array.from(document.querySelectorAll('.size-btn')).find(b => b.dataset.size === size);
            if (sizeBtn) sizeBtn.click();
        });
    }

    // Size selection
    document.querySelectorAll('.size-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.size-btn').forEach(b => {
                b.style.borderColor = 'var(--clr-border)';
                b.style.background  = 'transparent';
                b.style.color       = 'var(--clr-text-main)';
                b.classList.remove('active');
            });
            btn.style.borderColor = 'var(--clr-accent)';
            btn.style.background  = 'var(--clr-accent)';
            btn.style.color       = '#fff';
            btn.classList.add('active');
            selectedSize = btn.dataset.size;
        });
    });

    // Add to cart
    const cartBtn = document.getElementById('add-cart-btn');
    if (cartBtn) {
        cartBtn.addEventListener('click', async () => {
            cartBtn.disabled    = true;
            cartBtn.textContent = 'يتم الإضافة...';
            try {
                await CartService.addToCart(p, 1, selectedSize);
                cartBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg> تم الإضافة للسلة!';
                setTimeout(() => {
                    cartBtn.disabled    = false;
                    cartBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg> أضف للسلة';
                }, 2000);
            } catch {
                cartBtn.textContent = 'نفذ من المخزون';
                cartBtn.disabled    = false;
            }
        });
    }

    // Share
    const shareBtn = document.getElementById('share-btn');
    if (shareBtn) {
        shareBtn.addEventListener('click', async () => {
            const url  = window.location.href;
            const text = `شاهد هذا المنتج: ${p.name}`;
            if ('share' in navigator) {
                try { await navigator.share({ title: p.name, text, url }); return; }
                catch { /* fall through */ }
            }
            try {
                await navigator.clipboard.writeText(url);
                shareBtn.textContent = '✅ تم نسخ الرابط';
                setTimeout(() => { shareBtn.textContent = '↗ شارك المنتج'; }, 2000);
            } catch { /* ignore */ }
        });
    }
}

function _bindDoubleTapWishlist(p) {
    const mainImg = document.getElementById('main-img');
    if (!mainImg) return;

    let lastTap = 0;
    const DOUBLE_TAP_MS = 300;

    const _flashHeart = () => {
        const heart = document.createElement('div');
        heart.textContent = '❤️';
        heart.style.cssText = `
            position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) scale(0);
            font-size:5rem;pointer-events:none;z-index:9999;
            animation:_heartPop .6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
            filter:drop-shadow(0 10px 20px rgba(239,68,68,0.5));
        `;
        if (!document.getElementById('_heart-style')) {
            const s = document.createElement('style');
            s.id = '_heart-style';
            s.textContent = `@keyframes _heartPop{
                0%{opacity:1;transform:translate(-50%,-50%) scale(0)}
                40%{opacity:1;transform:translate(-50%,-50%) scale(1.6)}
                60%{opacity:1;transform:translate(-50%,-50%) scale(1.4)}
                100%{opacity:0;transform:translate(-50%,-50%) scale(1.8)}
            }`;
            document.head.appendChild(s);
        }
        document.body.appendChild(heart);
        setTimeout(() => heart.remove(), 650);
    };

    const _triggerAdd = () => {
        import('../services/wishlist.service.js').then(({ default: WishlistService }) => {
            // Only add and animate if not already in wishlist
            if (!WishlistService.isInWishlist(p.id)) {
                WishlistService.addToWishlist(p.id);
                _flashHeart();
            }
        }).catch(() => {});
    };

    const _handleDoubleTap = () => {
        const now = Date.now();
        if (now - lastTap < DOUBLE_TAP_MS) {
            _triggerAdd();
        }
        lastTap = now;
    };

    // Touch (mobile)
    mainImg.addEventListener('touchend', _handleDoubleTap, { passive: true });
    // Mouse (desktop double-click)
    mainImg.addEventListener('dblclick', _triggerAdd);
    mainImg.style.cursor = 'pointer';
}

async function _mountRecommendations(product) {
    const root = document.getElementById('recommendations-root');
    if (!root) return;

    // Related Products
    const relatedEl = document.createElement('div');
    root.appendChild(relatedEl);
    const related = new RelatedProductsComponent({
        container: relatedEl,
        seed: product,
        onNavigate: (p) => { window.location.href = `/pages/product.html?id=${p.id}`; },
    });
    await related.mount().catch(() => {});

    // Bundle Suggestions
    idle(async () => {
        const bundleEl = document.createElement('div');
        root.appendChild(bundleEl);
        const bundle = new BundleSuggestionsComponent({
            container: bundleEl,
            seed: product,
            onNavigate: (p) => { window.location.href = `/pages/product.html?id=${p.id}`; },
        });
        await bundle.mount().catch(() => {});

        // Outfit Suggestions
        idle(async () => {
            const outfitEl = document.createElement('div');
            root.appendChild(outfitEl);
            const outfit = new OutfitSuggestionsComponent({
                container: outfitEl,
                seed: product,
            });
            await outfit.mount().catch(() => {});
        }, 800);
    }, 800);
}

function _renderError(msg) {
    const root = document.getElementById('product-page');
    if (root) root.innerHTML = `
    <div style="text-align:center;padding:5rem 1rem;">
        <div style="margin-bottom:1rem;display:flex;justify-content:center;">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--clr-text-muted);"><circle cx="12" cy="12" r="10"></circle><path d="M16 16s-1.5-2-4-2-4 2-4 2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>
        </div>
        <h2>${msg}</h2>
        <a href="/pages/catalog.html" class="btn btn-primary" style="margin-top:1.5rem;">العودة للكتالوج</a>
    </div>`;
}
