/**
 * Outfit Suggestions Component
 * File: src/features/recommendation/OutfitSuggestionsComponent.js
 *
 * Visual Design:
 *   - Full-width editorial "Complete the Look" card
 *   - Mannequin-inspired vertical layout of outfit pieces
 *   - Style score meter per item
 *   - Total outfit budget calculator
 *   - "Style Tip" copywriting generated from product categories
 *   - Share outfit button (Web Share API with clipboard fallback)
 */

import { RecommendationService } from './RecommendationService.js';
import CartService               from '../../services/cart.service.js';
import { initLazyImages }        from '../../utils/lazyImage.js';

const CSS_ID = 'osc-css';
const CSS = `
.osc-section { margin-block: 3rem; }

/* ── Editorial header ─────────────────────────────── */
.osc-header { margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: .75rem; }
.osc-title  { font-size: 1.2rem; font-weight: 800; margin: 0 0 .2rem; }
.osc-subtitle { font-size: .8rem; color: var(--clr-text-muted,#a1a1aa); margin: 0; }
.osc-share-btn {
    display: flex;
    align-items: center;
    gap: .35rem;
    background: none;
    border: 1.5px solid var(--clr-border,#e5e5e5);
    border-radius: 999px;
    padding: .35rem .9rem;
    font-size: .75rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    color: var(--clr-text-muted,#a1a1aa);
    transition: border-color .15s ease, color .15s ease;
}
.osc-share-btn:hover { border-color: var(--clr-accent,#6366f1); color: var(--clr-accent,#6366f1); }

/* ── Outfit Grid ──────────────────────────────────── */
.osc-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.5rem;
}
@media(min-width: 640px) {
    .osc-grid { grid-template-columns: repeat(2, 1fr); }
}
@media(min-width: 900px) {
    .osc-grid { grid-template-columns: repeat(4, 1fr); }
}

/* ── Outfit item card ─────────────────────────────── */
.osc-card {
    background: var(--clr-surface,#fff);
    border: 1px solid var(--clr-border,#e5e5e5);
    border-radius: 16px;
    overflow: hidden;
    transition: transform .22s cubic-bezier(.34,1.56,.64,1), box-shadow .22s ease;
    cursor: pointer;
    position: relative;
}
.osc-card:hover {
    transform: translateY(-6px);
    box-shadow: 0 16px 40px rgba(0,0,0,.12);
}

/* Role label (👕 الجزء العلوي) */
.osc-role-label {
    position: absolute;
    top: .6rem;
    inset-inline-start: .6rem;
    background: rgba(0,0,0,.55);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    color: #fff;
    font-size: .7rem;
    font-weight: 700;
    padding: .2rem .6rem;
    border-radius: 999px;
    z-index: 2;
}

/* Seed indicator */
.osc-seed-label {
    position: absolute;
    top: .6rem;
    inset-inline-end: .6rem;
    background: linear-gradient(135deg,#6366f1,#8b5cf6);
    color: #fff;
    font-size: .68rem;
    font-weight: 800;
    padding: .2rem .6rem;
    border-radius: 999px;
    z-index: 2;
}

.osc-img-wrap {
    aspect-ratio: 3/4;
    overflow: hidden;
    position: relative;
    background: var(--clr-surface-2,#f5f5f5);
}
.osc-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform .5s ease;
}
.osc-card:hover .osc-img { transform: scale(1.06); }

/* Gradient overlay at bottom */
.osc-img-overlay {
    position: absolute;
    bottom: 0; inset-inline: 0;
    height: 45%;
    background: linear-gradient(to top, rgba(0,0,0,.6), transparent);
}

.osc-card-body { padding: .8rem; }
.osc-card-role-text { font-size: .7rem; color: var(--clr-text-muted,#a1a1aa); margin-bottom: .2rem; font-weight: 700; }
.osc-card-name {
    font-size: .82rem;
    font-weight: 700;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    line-height: 1.3;
    margin-bottom: .5rem;
}
.osc-price-row { display: flex; align-items: center; justify-content: space-between; }
.osc-price {
    font-size: .85rem;
    font-weight: 800;
    font-family: 'Outfit', sans-serif;
    color: var(--clr-accent,#6366f1);
}
.osc-price-sale { color: #ef4444; }
.osc-add-btn {
    background: none;
    border: 1.5px solid var(--clr-accent,#6366f1);
    color: var(--clr-accent,#6366f1);
    border-radius: 8px;
    padding: .3rem .7rem;
    font-size: .72rem;
    font-weight: 700;
    font-family: inherit;
    cursor: pointer;
    transition: background .15s ease, color .15s ease, transform .15s cubic-bezier(.34,1.56,.64,1);
}
.osc-add-btn:hover  { background: var(--clr-accent,#6366f1); color: #fff; transform: scale(1.04); }
.osc-add-btn:active { transform: scale(.97); }

/* ── Style Meter ──────────────────────────────────── */
.osc-style-meter { margin-top: .6rem; }
.osc-meter-label { display: flex; justify-content: space-between; font-size: .68rem; color: var(--clr-text-muted,#a1a1aa); margin-bottom: .2rem; }
.osc-meter-track { height: 3px; background: var(--clr-border,#e5e5e5); border-radius: 99px; overflow: hidden; }
.osc-meter-fill  {
    height: 100%;
    background: linear-gradient(90deg, #6366f1, #ec4899);
    border-radius: 99px;
    transition: width .8s cubic-bezier(.16,1,.3,1);
    width: 0%;   /* starts at 0, animated in via JS after mount */
}

/* ── Footer: Total + Add All ─────────────────────── */
.osc-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 1rem;
    margin-top: 1.5rem;
    background: var(--clr-surface,#fff);
    border: 1px solid var(--clr-border,#e5e5e5);
    border-radius: 16px;
    padding: 1rem 1.25rem;
}
.osc-total-label { font-size: .78rem; color: var(--clr-text-muted,#a1a1aa); }
.osc-total-price { font-size: 1.4rem; font-weight: 900; font-family: 'Outfit', sans-serif; }
.osc-add-all-btn {
    padding: .7rem 1.6rem;
    border-radius: 12px;
    border: none;
    background: linear-gradient(135deg, #6366f1, #ec4899);
    color: #fff;
    font-size: .88rem;
    font-weight: 700;
    font-family: inherit;
    cursor: pointer;
    box-shadow: 0 4px 16px rgba(99,102,241,.3);
    transition: transform .2s cubic-bezier(.34,1.56,.64,1), box-shadow .2s ease;
}
.osc-add-all-btn:hover  { transform: translateY(-2px) scale(1.02); box-shadow: 0 8px 24px rgba(99,102,241,.4); }
.osc-add-all-btn:active { transform: scale(.97); }

/* ── Style Tip box ────────────────────────────────── */
.osc-style-tip {
    margin-top: 1rem;
    background: linear-gradient(135deg, rgba(99,102,241,.06), rgba(236,72,153,.06));
    border: 1px solid rgba(99,102,241,.2);
    border-radius: 12px;
    padding: .85rem 1.1rem;
    display: flex;
    gap: .6rem;
    align-items: flex-start;
    font-size: .82rem;
    line-height: 1.5;
}
.osc-tip-icon { font-size: 1.1rem; flex-shrink: 0; margin-top: .1rem; }

/* Skeleton */
.osc-skeleton-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1.5rem; }
.osc-skeleton-card { border-radius: 16px; overflow: hidden; background: var(--clr-surface,#fff); border: 1px solid var(--clr-border,#e5e5e5); }
.osc-skeleton-img {
    aspect-ratio: 3/4;
    background: var(--gradient-skeleton,#e5e5e5);
    background-size: 200% 100%;
    animation: osc-shimmer 1.5s ease-in-out infinite;
}
.osc-skeleton-body { padding: .75rem; display: flex; flex-direction: column; gap: .35rem; }
.osc-skeleton-line { height: .65rem; border-radius: 999px; background: var(--gradient-skeleton,#e5e5e5); background-size: 200% 100%; animation: osc-shimmer 1.5s ease-in-out infinite; }
@keyframes osc-shimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }
`;

// ─────────────────────────────────────────────────────────────────────────────
// Style Tip Generator — rule-based copy for the tip box
// ─────────────────────────────────────────────────────────────────────────────
const STYLE_TIPS = {
    'قمصان':    '✨ القميص الأبيض هو الأساس الأمثل لأي طقم — يمكن تنسيقه مع الجينز أو البنطلون الرسمي.',
    'تيشيرتات': '🎨 اختر ألوان Neutral للتيشيرت مع قطع أسفل مميزة لإطلالة متوازنة وعصرية.',
    'فساتين':   '👗 الفستان المنسدل يبدو أجمل مع حزام بسيط وحذاء مكشوف الأصابع في الصيف.',
    'بناطيل':   '👖 البنطلون الكلاسيك Slim Fit هو الخيار الأمثل للمناسبات العملية والاجتماعية.',
    'جاكيتات':  '🧥 الجاكيت يرفع فوراً مستوى أي لوك casual — ضعه فوق تيشيرت بسيط لمظهر أنيق.',
    'أحذية':    '👟 الحذاء الأبيض Clean Sneakers يناسب معظم الأطقم ويعطي إحساساً نضيفاً وعصرياً.',
    'default':  '💡 نصيحة: ابدأ بألوان Neutral (بيج، أبيض، رمادي) كقاعدة وأضف قطعة واحدة بلون مميز.',
};

function _getStyleTip(product) {
    const cat = product?.categories?.[0]?.name ?? 'default';
    return STYLE_TIPS[cat] ?? STYLE_TIPS['default'];
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export default class OutfitSuggestionsComponent {
    /**
     * @param {Object}   options
     * @param {Element}  options.container
     * @param {Object}   options.seed         - Current product (anchor of the outfit)
     * @param {Function} [options.onAddToCart] - (product) => void
     * @param {Function} [options.onNavigate]  - (product) => void
     */
    constructor({ container, seed, onAddToCart, onNavigate }) {
        this.container    = container;
        this.seed         = seed;
        this._onAddToCart = onAddToCart ?? ((p) => CartService.addToCart(p, 1, 'M'));
        this._onNavigate  = onNavigate  ?? ((p) => {
            window.location.href = `/pages/product.html?id=${p.id}`;
        });
        this._outfitItems = [];  // all items including seed
        this._root        = null;
    }

    async mount() {
        this._injectCSS();
        this._root = document.createElement('section');
        this._root.className = 'osc-section';
        this._root.id        = 'outfit-suggestions';
        this.container.appendChild(this._root);

        this._renderHeader();
        this._renderSkeleton();

        try {
            const companions = await RecommendationService.getOutfit(this.seed);
            if (companions.length === 0) { this._root.remove(); return; }

            // Combine seed + outfit companions
            const seedEntry = {
                product: this.seed,
                score:   100,
                reason:  '👑 المنتج الحالي',
                isSeed:  true,
            };
            this._outfitItems = [seedEntry, ...companions.map(p => ({ product: p, score: p.score, reason: p.reason, isSeed: false }))];

            this._root.querySelector('#osc-skeleton')?.remove();
            this._renderGrid();
            this._renderFooter();
            this._renderStyleTip();

            initLazyImages(this._root);

            // Animate score meters after mount
            requestAnimationFrame(() => {
                this._root.querySelectorAll('.osc-meter-fill').forEach(el => {
                    el.style.width = el.dataset.score + '%';
                });
            });
        } catch {
            this._root.remove();
        }
    }

    destroy() {
        this._root?.remove();
        this._root = null;
    }

    // ── Rendering ──────────────────────────────────────────────────────────────
    _renderHeader() {
        const header = document.createElement('div');
        header.className = 'osc-header';

        const info = document.createElement('div');
        info.innerHTML = `
            <h2 class="osc-title">👗 أكمل إطلالتك</h2>
            <p class="osc-subtitle">طقم مقترح لك من مستشار الأزياء الذكي</p>
        `;

        // Share button
        const shareBtn = document.createElement('button');
        shareBtn.className   = 'osc-share-btn';
        shareBtn.innerHTML   = '↗ شارك الطقم';
        shareBtn.addEventListener('click', () => this._shareOutfit());

        header.appendChild(info);
        header.appendChild(shareBtn);
        this._root.appendChild(header);
    }

    _renderSkeleton() {
        const sk = document.createElement('div');
        sk.className = 'osc-skeleton-grid';
        sk.id        = 'osc-skeleton';
        sk.innerHTML = [1,2,3,4].map(() => `
            <div class="osc-skeleton-card">
                <div class="osc-skeleton-img"></div>
                <div class="osc-skeleton-body">
                    <div class="osc-skeleton-line" style="width:40%"></div>
                    <div class="osc-skeleton-line" style="width:80%"></div>
                    <div class="osc-skeleton-line" style="width:55%"></div>
                </div>
            </div>
        `).join('');
        this._root.appendChild(sk);
    }

    _renderGrid() {
        const grid = document.createElement('div');
        grid.className = 'osc-grid stagger-children';

        this._outfitItems.forEach(entry => {
            grid.appendChild(this._buildCard(entry));
        });

        this._root.appendChild(grid);
    }

    _buildCard({ product, score, reason, isSeed }) {
        const card = document.createElement('article');
        card.className = 'osc-card';

        // Role label (visually on the image)
        if (reason) {
            const roleLabel = document.createElement('div');
            roleLabel.className   = 'osc-role-label';
            roleLabel.textContent = reason;
            card.appendChild(roleLabel);
        }

        if (isSeed) {
            const seedLabel = document.createElement('div');
            seedLabel.className   = 'osc-seed-label';
            seedLabel.textContent = 'المختار';
            card.appendChild(seedLabel);
        }

        // Image
        const imgWrap = document.createElement('div');
        imgWrap.className = 'osc-img-wrap';

        const img = document.createElement('img');
        img.className   = 'osc-img lazy';
        img.src         = '/assets/images/placeholder.svg';
        img.dataset.src = product.image;
        img.alt         = product.name;
        img.decoding    = 'async';

        const overlay = document.createElement('div');
        overlay.className = 'osc-img-overlay';

        imgWrap.appendChild(img);
        imgWrap.appendChild(overlay);
        card.appendChild(imgWrap);

        // Body
        const body = document.createElement('div');
        body.className = 'osc-card-body';

        if (product.categories[0]) {
            const cat = document.createElement('p');
            cat.className   = 'osc-card-role-text';
            cat.textContent = product.categories[0].name;
            body.appendChild(cat);
        }

        const name = document.createElement('p');
        name.className   = 'osc-card-name';
        name.textContent = product.name;

        const priceRow = document.createElement('div');
        priceRow.className = 'osc-price-row';

        const price = document.createElement('span');
        price.className   = product.onSale ? 'osc-price osc-price-sale' : 'osc-price';
        price.textContent = `${product.salePrice ?? product.price} ج.م`;

        const addBtn = document.createElement('button');
        addBtn.className   = 'osc-add-btn';
        addBtn.textContent = '+ سلة';
        addBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            try {
                this._onAddToCart(product);
                addBtn.textContent = '✅';
                setTimeout(() => { addBtn.textContent = '+ سلة'; }, 1500);
            } catch { /* out of stock */ }
        });

        priceRow.appendChild(price);
        priceRow.appendChild(addBtn);

        // Style meter
        const meter = document.createElement('div');
        meter.className = 'osc-style-meter';
        meter.innerHTML = `
            <div class="osc-meter-label">
                <span>تناسق الطقم</span>
                <span>${Math.min(score, 100)}%</span>
            </div>
            <div class="osc-meter-track">
                <div class="osc-meter-fill" data-score="${Math.min(score, 100)}" style="width:0%"></div>
            </div>
        `;

        body.appendChild(name);
        body.appendChild(priceRow);
        body.appendChild(meter);
        card.appendChild(body);

        // Navigate on click
        card.addEventListener('click', (e) => {
            if (e.target.closest('.osc-add-btn')) return;
            this._onNavigate(product);
        });

        return card;
    }

    _renderFooter() {
        const total = this._outfitItems.reduce(
            (s, { product: p }) => s + (p.salePrice ?? p.price), 0
        );

        const footer = document.createElement('div');
        footer.className = 'osc-footer';
        footer.innerHTML = `
            <div>
                <p class="osc-total-label">إجمالي تكلفة الطقم الكامل (${this._outfitItems.length} قطع)</p>
                <p class="osc-total-price">${total.toFixed(2)} ج.م</p>
            </div>
        `;

        const addAllBtn = document.createElement('button');
        addAllBtn.className   = 'osc-add-all-btn';
        addAllBtn.textContent = '🛒 أضف الطقم كاملاً للسلة';
        addAllBtn.addEventListener('click', () => this._handleAddAll(addAllBtn));
        footer.appendChild(addAllBtn);

        this._root.appendChild(footer);
    }

    _renderStyleTip() {
        const tip = document.createElement('div');
        tip.className = 'osc-style-tip';
        tip.innerHTML = `
            <span class="osc-tip-icon">💡</span>
            <span>${_getStyleTip(this.seed)}</span>
        `;
        this._root.appendChild(tip);
    }

    // ── Actions ────────────────────────────────────────────────────────────────
    async _handleAddAll(btn) {
        btn.disabled    = true;
        btn.textContent = 'يتم الإضافة...';

        let count = 0;
        this._outfitItems.forEach(({ product: p }) => {
            try { this._onAddToCart(p); count++; } catch { /* skip */ }
        });

        btn.textContent = `✅ أُضيف ${count} منتجات للسلة!`;
        setTimeout(() => {
            btn.disabled    = false;
            btn.textContent = '🛒 أضف الطقم كاملاً للسلة';
        }, 2500);
    }

    async _shareOutfit() {
        const names = this._outfitItems.map(({ product: p }) => p.name).join(' + ');
        const text  = `🛍️ شاهد هذا الطقم الرائع: ${names}`;
        const url   = window.location.href;
        const full  = `${text}\n${url}`;

        // ── 1. Prefer the native Share Sheet (mobile-first)
        if ('share' in navigator) {
            try {
                await navigator.share({ title: 'طقم مقترح من ستايل هاوس', text, url });
                return;
            } catch { /* user cancelled — fall through to clipboard */ }
        }

        // ── 2. Modern Clipboard API (works when tab is focused)
        let copied = false;
        if ('clipboard' in navigator) {
            try {
                await navigator.clipboard.writeText(full);
                copied = true;
            } catch { /* tab not focused or permission denied — fall through */ }
        }

        // ── 3. FIXED: legacy execCommand fallback (works in all browsers incl. Safari)
        //    Use when clipboard API is unavailable or permission was denied.
        if (!copied) {
            const ta = document.createElement('textarea');
            ta.value = full;
            // Move off-screen so it never causes layout shift
            Object.assign(ta.style, { position: 'fixed', inset: '-9999px', opacity: '0' });
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); copied = true; } catch { /* last resort failed */ }
            ta.remove();
        }

        // ── Visual feedback
        const btn = this._root?.querySelector('.osc-share-btn');
        if (btn) {
            btn.textContent = copied ? '✅ تم النسخ' : '⚠️ يرجى النسخ يدوياً';
            setTimeout(() => { btn.textContent = '↗ شارك الطقم'; }, 2500);
        }
    }


    _injectCSS() {
        if (document.getElementById(CSS_ID)) return;
        const s = document.createElement('style');
        s.id = CSS_ID;
        s.textContent = CSS;
        document.head.appendChild(s);
    }
}
