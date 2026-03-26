/**
 * Bundle Suggestions Component
 * File: src/features/recommendation/BundleSuggestionsComponent.js
 *
 * Renders a "Complete the look — buy together and save" section.
 *
 * Visual design:
 *   - Seed product + companion items in a cohesive panel
 *   - Running total with savings badge
 *   - "Add bundle to cart" CTA
 *   - Individual items can be removed from the bundle
 */

import { RecommendationService } from './RecommendationService.js';
import CartService               from '../../services/cart.service.js';
import { initLazyImages }        from '../../utils/lazyImage.js';

const CSS_ID = 'bsc-css';
const CSS = `
.bsc-section {
    margin-block: 3rem;
}
.bsc-header { margin-bottom: 1.25rem; }
.bsc-title  { font-size: 1.2rem; font-weight: 800; margin: 0 0 .2rem; }
.bsc-subtitle { font-size: .8rem; color: var(--clr-text-muted,#a1a1aa); margin: 0; }

/* Bundle panel */
.bsc-panel {
    background: var(--clr-surface,#fff);
    border: 1px solid var(--clr-border,#e5e5e5);
    border-radius: 18px;
    overflow: hidden;
}

/* Items row */
.bsc-items {
    display: flex;
    align-items: stretch;
    gap: 0;
    overflow-x: auto;
    padding: 1.25rem;
    scrollbar-width: thin;
    flex-wrap: wrap;
    gap: 1rem;
}

/* "+" connector */
.bsc-connector {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.25rem;
    color: var(--clr-text-muted,#a1a1aa);
    padding: 0 .25rem;
    flex-shrink: 0;
    align-self: center;
}

/* Individual bundle item card */
.bsc-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .5rem;
    min-width: 130px;
    max-width: 150px;
    position: relative;
    text-align: center;
    transition: opacity .2s ease;
}
.bsc-item.removed { opacity: .35; }

.bsc-item-img-wrap {
    width: 100%;
    aspect-ratio: 3/4;
    border-radius: 12px;
    overflow: hidden;
    position: relative;
    border: 1.5px solid var(--clr-border,#e5e5e5);
}
.bsc-item-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform .4s ease;
}
.bsc-item:hover .bsc-item-img { transform: scale(1.05); }

/* Seed badge */
.bsc-seed-badge {
    position: absolute;
    bottom: .4rem;
    inset-inline: .3rem;
    background: rgba(99,102,241,.85);
    color: #fff;
    font-size: 9px;
    font-weight: 700;
    padding: 2px 5px;
    border-radius: 6px;
    text-align: center;
}

/* Remove/restore toggle */
.bsc-remove-btn {
    position: absolute;
    top: .3rem;
    inset-inline-end: .3rem;
    width: 22px; height: 22px;
    border-radius: 50%;
    background: rgba(239,68,68,.85);
    color: #fff;
    border: none;
    font-size: .8rem;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: transform .18s cubic-bezier(.34,1.56,.64,1), background .15s;
    z-index: 2;
}
.bsc-remove-btn:hover      { transform: scale(1.18); }
.bsc-remove-btn.restore    { background: rgba(16,185,129,.85); }
.bsc-remove-btn.restore:hover { transform: scale(1.18); }

.bsc-item-name {
    font-size: .74rem;
    font-weight: 600;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    line-height: 1.3;
}
.bsc-item-price {
    font-size: .78rem;
    font-weight: 800;
    font-family: 'Outfit', sans-serif;
    color: var(--clr-accent,#6366f1);
}

/* Footer: total + CTA */
.bsc-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: .75rem;
    padding: 1rem 1.25rem;
    border-top: 1px solid var(--clr-border,#e5e5e5);
    background: linear-gradient(90deg, rgba(99,102,241,.04), rgba(236,72,153,.04));
}
.bsc-total-wrap { display: flex; flex-direction: column; gap: .15rem; }
.bsc-total-label { font-size: .72rem; color: var(--clr-text-muted,#a1a1aa); }
.bsc-total-row   { display: flex; align-items: baseline; gap: .5rem; }
.bsc-total-price { font-size: 1.3rem; font-weight: 900; font-family: 'Outfit', sans-serif; }
.bsc-savings-badge {
    background: linear-gradient(135deg,#10b981,#059669);
    color: #fff;
    font-size: .68rem;
    font-weight: 800;
    padding: 2px 7px;
    border-radius: 999px;
}
.bsc-add-btn {
    padding: .65rem 1.5rem;
    border-radius: 12px;
    border: none;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    color: #fff;
    font-size: .88rem;
    font-weight: 700;
    font-family: inherit;
    cursor: pointer;
    transition: transform .2s cubic-bezier(.34,1.56,.64,1), box-shadow .2s ease;
    box-shadow: 0 4px 14px rgba(99,102,241,.35);
}
.bsc-add-btn:hover  { transform: translateY(-2px) scale(1.02); box-shadow: 0 8px 20px rgba(99,102,241,.4); }
.bsc-add-btn:active { transform: scale(.97); }

/* Skeleton */
.bsc-skeleton-panel {
    display: flex;
    gap: 1rem;
    padding: 1.25rem;
    background: var(--clr-surface,#fff);
    border: 1px solid var(--clr-border,#e5e5e5);
    border-radius: 18px;
}
.bsc-skeleton-item { display: flex; flex-direction: column; gap: .4rem; min-width: 130px; }
.bsc-skeleton-img  {
    aspect-ratio: 3/4;
    border-radius: 12px;
    background: var(--gradient-skeleton,#e5e5e5);
    background-size: 200% 100%;
    animation: bsc-shimmer 1.5s ease-in-out infinite;
}
.bsc-skeleton-line {
    height: .65rem;
    border-radius: 999px;
    background: var(--gradient-skeleton,#e5e5e5);
    background-size: 200% 100%;
    animation: bsc-shimmer 1.5s ease-in-out infinite;
}
@keyframes bsc-shimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }
`;

export default class BundleSuggestionsComponent {
    /**
     * @param {Object}   options
     * @param {Element}  options.container
     * @param {Object}   options.seed         - The anchor product
     * @param {Function} [options.onAddToCart] - (products[]) => void
     */
    constructor({ container, seed, onAddToCart }) {
        this.container    = container;
        this.seed         = seed;
        this._onAddToCart = onAddToCart ?? null;
        this._items       = [];        // [{ product, included: boolean }]
        this._root        = null;
        this._panelEl     = null;
    }

    async mount() {
        this._injectCSS();
        this._root = document.createElement('section');
        this._root.className = 'bsc-section';
        this._root.id        = 'bundle-suggestions';
        this.container.appendChild(this._root);

        this._renderHeader();
        this._renderSkeleton();

        try {
            const companions = await RecommendationService.getBundle(this.seed);
            if (companions.length === 0) { this._root.remove(); return; }

            // Build item list: seed first, then companions
            this._items = [
                { product: this.seed, included: true, isSeed: true },
                ...companions.map(p => ({ product: p, included: true, isSeed: false })),
            ];

            this._renderPanel();
            initLazyImages(this._root);
        } catch {
            this._root.remove();
        }
    }

    destroy() {
        this._root?.remove();
        this._root  = null;
    }

    // ── Rendering ──────────────────────────────────────────────────────────────
    _renderHeader() {
        const header = document.createElement('div');
        header.className = 'bsc-header';
        header.innerHTML = `
            <h2 class="bsc-title">🎁 اشتريهم معاً ووفّر</h2>
            <p class="bsc-subtitle">منتجات تكمل بعضها — اخترها معاً للحصول على إطلالة متكاملة</p>
        `;
        this._root.appendChild(header);
    }

    _renderSkeleton() {
        const sk = document.createElement('div');
        sk.className = 'bsc-skeleton-panel';
        sk.id        = 'bsc-skeleton';
        sk.innerHTML = [1,2,3,4].map(() => `
            <div class="bsc-skeleton-item">
                <div class="bsc-skeleton-img"></div>
                <div class="bsc-skeleton-line" style="width:80%"></div>
                <div class="bsc-skeleton-line" style="width:50%"></div>
            </div>
        `).join('');
        this._root.appendChild(sk);
    }

    _renderPanel() {
        // Remove skeleton
        this._root.querySelector('#bsc-skeleton')?.remove();

        this._panelEl = document.createElement('div');
        this._panelEl.className = 'bsc-panel';

        const itemsRow = document.createElement('div');
        itemsRow.className = 'bsc-items';
        itemsRow.id        = 'bsc-items-row';

        this._items.forEach((entry, idx) => {
            if (idx > 0) {
                const plus = document.createElement('div');
                plus.className   = 'bsc-connector';
                plus.textContent = '+';
                itemsRow.appendChild(plus);
            }
            itemsRow.appendChild(this._buildItemCard(entry, idx));
        });

        this._panelEl.appendChild(itemsRow);
        this._panelEl.appendChild(this._buildFooter());
        this._root.appendChild(this._panelEl);
    }

    _buildItemCard(entry, idx) {
        const { product, isSeed } = entry;
        const wrapper = document.createElement('div');
        wrapper.className = 'bsc-item';
        wrapper.id        = `bsc-item-${idx}`;

        // Image wrap
        const imgWrap = document.createElement('div');
        imgWrap.className = 'bsc-item-img-wrap';

        const img = document.createElement('img');
        img.className   = 'bsc-item-img lazy';
        img.src         = '/assets/images/placeholder.svg';
        img.dataset.src = product.image;
        img.alt         = product.name;
        img.decoding    = 'async';
        imgWrap.appendChild(img);

        if (isSeed) {
            const badge = document.createElement('div');
            badge.className   = 'bsc-seed-badge';
            badge.textContent = 'المنتج الحالي';
            imgWrap.appendChild(badge);
        } else {
            // Remove/restore toggle button
            const removeBtn = document.createElement('button');
            removeBtn.className   = 'bsc-remove-btn';
            removeBtn.textContent = '×';
            removeBtn.title       = 'إزالة من الطقم';
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                entry.included = !entry.included;
                wrapper.classList.toggle('removed', !entry.included);
                removeBtn.classList.toggle('restore', !entry.included);
                removeBtn.textContent = entry.included ? '×' : '↩';
                removeBtn.title       = entry.included ? 'إزالة من الطقم' : 'إضافة للطقم';
                this._updateFooter();
            });
            imgWrap.appendChild(removeBtn);
        }

        wrapper.appendChild(imgWrap);

        const name = document.createElement('p');
        name.className   = 'bsc-item-name';
        name.textContent = product.name;

        const price = document.createElement('p');
        price.className   = 'bsc-item-price';
        price.textContent = `${product.salePrice ?? product.price} ج.م`;

        wrapper.appendChild(name);
        wrapper.appendChild(price);
        return wrapper;
    }

    _buildFooter() {
        const footer = document.createElement('div');
        footer.className = 'bsc-footer';
        footer.id        = 'bsc-footer';

        const totalWrap  = document.createElement('div');
        totalWrap.className = 'bsc-total-wrap';
        totalWrap.id        = 'bsc-total-wrap';

        const addBtn = document.createElement('button');
        addBtn.className   = 'bsc-add-btn';
        addBtn.id          = 'bsc-add-btn';
        addBtn.textContent = '🛒 أضف الطقم للسلة';
        addBtn.addEventListener('click', () => this._handleAddBundle(addBtn));

        footer.appendChild(totalWrap);
        footer.appendChild(addBtn);
        this._updateFooterContent(totalWrap);
        return footer;
    }

    _updateFooter() {
        const totalWrap = this._panelEl?.querySelector('#bsc-total-wrap');
        if (totalWrap) this._updateFooterContent(totalWrap);
    }

    _updateFooterContent(totalWrap) {
        const included  = this._items.filter(e => e.included);
        const total     = included.reduce((s, e) => s + (e.product.salePrice ?? e.product.price), 0);
        const original  = included.reduce((s, e) => s + (e.product.regularPrice || e.product.price), 0);
        const savings   = Math.max(0, original - total);

        totalWrap.innerHTML = `
            <span class="bsc-total-label">إجمالي ${included.length} قطع</span>
            <div class="bsc-total-row">
                <span class="bsc-total-price">${total.toFixed(2)} ج.م</span>
                ${savings > 0 ? `<span class="bsc-savings-badge">وفّرت ${savings.toFixed(0)} ج.م</span>` : ''}
            </div>
        `;
    }

    async _handleAddBundle(btn) {
        const included = this._items.filter(e => e.included);
        if (included.length === 0) return;

        btn.disabled     = true;
        btn.textContent  = 'يتم الإضافة...';

        let added = 0;
        included.forEach(({ product }) => {
            try {
                if (this._onAddToCart) {
                    this._onAddToCart(product);
                } else {
                    CartService.addToCart(product, 1, 'M');
                }
                added++;
            } catch { /* individual failures are silent */ }
        });

        btn.textContent  = `✅ تمت إضافة ${added} منتجات!`;
        setTimeout(() => {
            btn.disabled    = false;
            btn.textContent = '🛒 أضف الطقم للسلة';
        }, 2500);
    }

    _injectCSS() {
        if (document.getElementById(CSS_ID)) return;
        const s = document.createElement('style');
        s.id = CSS_ID;
        s.textContent = CSS;
        document.head.appendChild(s);
    }
}
