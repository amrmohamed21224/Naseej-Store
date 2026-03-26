/**
 * Related Products Component
 * File: src/features/recommendation/RelatedProductsComponent.js
 *
 * Renders:
 *   - Related products horizontal scroll row
 *   - Recently viewed products row
 *   - Trending products row (when no seed is available)
 *
 * DOES NOT:
 *   - Fetch data directly
 *   - Calculate scores or apply business rules
 *   - Modify global state
 */

import { RecommendationService } from './RecommendationService.js';
import CartService               from '../../services/cart.service.js';
import { initLazyImages }        from '../../utils/lazyImage.js';

// ─────────────────────────────────────────────────────────────────────────────
// Scoped CSS — injected once, never duplicated
// ─────────────────────────────────────────────────────────────────────────────
const CSS_ID = 'rpc-css';
const CSS = `
/* ── Section wrapper ─────────────────────────────── */
.rpc-section {
    margin-block: 3rem;
}
.rpc-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 1.25rem;
    flex-wrap: wrap;
    gap: .5rem;
}
.rpc-title {
    font-size: 1.2rem;
    font-weight: 800;
    margin: 0;
}
.rpc-subtitle {
    font-size: .8rem;
    color: var(--clr-text-muted, #a1a1aa);
    margin: .2rem 0 0;
}
/* .rpc-see-all is now the global .see-all-link class in design-system.css */

/* ── Horizontal scroll row ───────────────────────── */
.rpc-scroll-row {
    display: flex;
    gap: 1rem;
    overflow-x: auto;
    padding-bottom: .75rem;
    scroll-snap-type: x mandatory;
    scrollbar-width: thin;
}
.rpc-scroll-row::-webkit-scrollbar        { height: 4px; }
.rpc-scroll-row::-webkit-scrollbar-track  { background: transparent; }
.rpc-scroll-row::-webkit-scrollbar-thumb  { background: var(--clr-border, #e5e5e5); border-radius: 2px; }

/* ── Product mini card ───────────────────────────── */
.rpc-card {
    min-width: 168px;
    max-width: 168px;
    flex-shrink: 0;
    scroll-snap-align: start;
    background: var(--clr-surface, #fff);
    border: 1px solid var(--clr-border, #e5e5e5);
    border-radius: 14px;
    overflow: hidden;
    cursor: pointer;
    transition: transform .22s cubic-bezier(.34,1.56,.64,1), box-shadow .22s ease;
    display: flex;
    flex-direction: column;
}
.rpc-card:hover {
    transform: translateY(-5px) scale(1.01);
    box-shadow: 0 12px 32px rgba(0,0,0,.1);
}

.rpc-card-img-wrap {
    position: relative;
    aspect-ratio: 3/4;
    overflow: hidden;
    background: var(--clr-surface-2, #f5f5f5);
}
.rpc-card-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform .5s ease;
}
.rpc-card:hover .rpc-card-img { transform: scale(1.07); }

/* Quick-add on hover */
.rpc-quick-add {
    position: absolute;
    bottom: 0;
    inset-inline: 0;
    background: rgba(0,0,0,.65);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    color: #fff;
    font-size: .72rem;
    font-weight: 700;
    font-family: inherit;
    border: none;
    padding: .5rem;
    cursor: pointer;
    opacity: 0;
    transform: translateY(100%);
    transition: opacity .2s ease, transform .2s ease;
    width: 100%;
    text-align: center;
}
.rpc-card:hover .rpc-quick-add { opacity: 1; transform: translateY(0); }
.rpc-quick-add:active { background: rgba(99,102,241,.85); }

/* Sale badge */
.rpc-badge-sale {
    position: absolute;
    top: .4rem;
    inset-inline-start: .4rem;
    background: #ef4444;
    color: #fff;
    font-size: 10px;
    font-weight: 800;
    padding: 2px 7px;
    border-radius: 999px;
}

/* Reason badge */
.rpc-badge-reason {
    position: absolute;
    top: .4rem;
    inset-inline-end: .4rem;
    background: rgba(99,102,241,.85);
    backdrop-filter: blur(4px);
    color: #fff;
    font-size: 9px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 999px;
    max-width: 90px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.rpc-card-body { padding: .65rem; flex: 1; display: flex; flex-direction: column; gap: .2rem; }
.rpc-card-cat  { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .07em; color: var(--clr-accent, #6366f1); }
.rpc-card-name {
    font-size: .77rem;
    font-weight: 600;
    line-height: 1.3;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
.rpc-card-price {
    margin-top: auto;
    padding-top: .3rem;
    font-size: .8rem;
    font-weight: 800;
    font-family: 'Outfit', sans-serif;
    display: flex;
    gap: .35rem;
    align-items: baseline;
}
.rpc-price-sale { color: #ef4444; }
.rpc-price-reg  { font-size: .68rem; font-weight: 400; text-decoration: line-through; color: var(--clr-text-muted, #a1a1aa); }

/* ── Score bar (optional — shows relevance visually) ─ */
.rpc-score-bar {
    height: 2px;
    background: linear-gradient(90deg, #6366f1, #ec4899);
    border-radius: 1px;
    margin-top: .3rem;
    transform-origin: left;
}

/* ── Skeleton ─────────────────────────────────────── */
.rpc-skeleton-row { display: flex; gap: 1rem; overflow: hidden; }
.rpc-skeleton-card {
    min-width: 168px;
    border-radius: 14px;
    overflow: hidden;
    background: var(--clr-surface, #fff);
    border: 1px solid var(--clr-border, #e5e5e5);
    flex-shrink: 0;
}
.rpc-skeleton-img {
    aspect-ratio: 3/4;
    background: var(--gradient-skeleton, #e5e5e5);
    background-size: 200% 100%;
    animation: rpc-shimmer 1.5s ease-in-out infinite;
}
.rpc-skeleton-body { padding: .65rem; display: flex; flex-direction: column; gap: .35rem; }
.rpc-skeleton-line {
    height: .65rem;
    border-radius: 999px;
    background: var(--gradient-skeleton, #e5e5e5);
    background-size: 200% 100%;
    animation: rpc-shimmer 1.5s ease-in-out infinite;
}
@keyframes rpc-shimmer {
    0%   { background-position: -200% center; }
    100% { background-position:  200% center; }
}

/* ── Recently viewed — full-image card style with arrows ── */
.rpc-recent-outer { position: relative; }
.rpc-recent-wrap {
    display: flex;
    gap: 1rem;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    padding: .5rem 0;
    scrollbar-width: none;
    -ms-overflow-style: none;
}
.rpc-recent-wrap::-webkit-scrollbar { display: none; }

.rpc-recent-card {
    position: relative;
    min-width: 180px;
    max-width: 180px;
    aspect-ratio: 3/4;
    border-radius: 16px;
    overflow: hidden;
    flex-shrink: 0;
    scroll-snap-align: start;
    cursor: pointer;
    box-shadow: 0 4px 16px rgba(0,0,0,0.12);
    transition: transform .4s cubic-bezier(.34,1.56,.64,1), box-shadow .4s ease;
}
.rpc-recent-card:hover {
    transform: translateY(-6px) scale(1.02);
    box-shadow: 0 16px 40px rgba(0,0,0,0.2);
}
.rpc-recent-card img {
    width: 100%; height: 100%;
    object-fit: cover;
    transition: transform .5s ease;
}
.rpc-recent-card:hover img { transform: scale(1.08); }

.rpc-recent-overlay {
    position: absolute;
    bottom: 0; inset-inline: 0;
    padding: .75rem;
    background: linear-gradient(to top, rgba(0,0,0,.75) 0%, transparent 100%);
    display: flex; flex-direction: column; gap: .2rem;
    pointer-events: none;
}
.rpc-recent-overlay .rpc-r-name {
    font-size: .82rem; font-weight: 700; color: #fff;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.rpc-recent-overlay .rpc-r-price {
    font-size: .78rem; font-weight: 800; color: var(--clr-accent, #818cf8);
    font-family: 'Outfit', sans-serif;
}

/* Arrow buttons */
.rpc-arrow {
    position: absolute;
    top: 50%; transform: translateY(-50%);
    width: 36px; height: 36px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--clr-surface, #fff) 85%, transparent);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border: 1.5px solid color-mix(in srgb, var(--clr-border, #e5e5e5) 50%, transparent);
    color: var(--clr-text-main);
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    z-index: 5;
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    transition: all .2s ease;
}
.rpc-arrow:hover {
    background: var(--clr-accent);
    border-color: var(--clr-accent);
    color: #fff;
    box-shadow: 0 6px 20px var(--accent-glow, rgba(99,102,241,.3));
    transform: translateY(-50%) scale(1.1);
}
[data-theme="dark"] .rpc-arrow {
    background: color-mix(in srgb, var(--clr-surface, #171717) 70%, transparent);
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}
.rpc-arrow-prev { inset-inline-end: -6px; }
.rpc-arrow-next { inset-inline-start: -6px; }
`;

function _injectCSS() {
    if (document.getElementById(CSS_ID)) return;
    const s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
}

// ─────────────────────────────────────────────────────────────────────────────
// Component Class
// ─────────────────────────────────────────────────────────────────────────────
export default class RelatedProductsComponent {
    /**
     * @param {Object} options
     * @param {Element}  options.container  - Where to mount
     * @param {Object}   options.seed       - Current (seed) product
     * @param {boolean}  [options.showRecent=true]    - Include recently viewed row
     * @param {boolean}  [options.showTrending=true]  - Include trending row if related is empty
     * @param {Function} [options.onAddToCart]        - (product) => void
     * @param {Function} [options.onNavigate]         - (product) => void
     */
    constructor({ container, seed, showRecent = true, showTrending = true, onAddToCart, onNavigate }) {
        this.container    = container;
        this.seed         = seed;
        this.showRecent   = showRecent;
        this.showTrending = showTrending;
        this._onAddToCart = onAddToCart ?? ((p) => CartService.addToCart(p, 1, 'M'));
        this._onNavigate  = onNavigate  ?? ((p) => {
            window.location.href = `/pages/product.html?id=${p.id}`;
        });
        this._root = null;
    }

    async mount() {
        _injectCSS();
        this._root = document.createElement('div');
        this._root.className = 'rpc-root';
        this.container.appendChild(this._root);

        // Render all rows in parallel — each is independently progressive
        await Promise.allSettled([
            this._mountRelatedRow(),
            this.showRecent   ? this._mountRecentRow()    : Promise.resolve(),
            this.showTrending ? this._mountTrendingRow()  : Promise.resolve(),
        ]);

        initLazyImages(this._root);
    }

    destroy() {
        this._root?.remove();
        this._root = null;
    }

    // ── Related ───────────────────────────────────────────────────────────────
    async _mountRelatedRow() {
        const section = this._buildSection({
            id:       'rpc-related',
            title:    '🛍️ منتجات ذات صلة',
            subtitle: 'بناءً على ما تشاهده الآن',
            seeAll:   '/pages/catalog.html',
        });
        this._root.appendChild(section);

        const scrollRow = section.querySelector('.rpc-scroll-row') ?? this._buildScrollPlaceholder(section);

        try {
            const products = await RecommendationService.getRelated(this.seed, { limit: 8 });
            if (products.length === 0) { section.remove(); return; }
            this._renderCards(scrollRow, products);
        } catch {
            section.remove();
        }
    }

    // ── Recently Viewed ───────────────────────────────────────────────────────
    async _mountRecentRow() {
        const recent = RecommendationService.getRecentlyViewed(this.seed?.id, 8);
        if (recent.length === 0) return;

        const section = this._buildSection({
            id:       'rpc-recent',
            title:    '🕐 شاهدته مؤخراً',
            subtitle: '',
        });
        this._root.appendChild(section);

        const body = section.querySelector('.rpc-scroll-row');
        if (!body) return;

        // Create outer wrapper with arrows
        const outer = document.createElement('div');
        outer.className = 'rpc-recent-outer';
        body.className = 'rpc-recent-wrap';
        body.parentNode.insertBefore(outer, body);
        outer.appendChild(body);

        // Arrow buttons
        const prevBtn = document.createElement('button');
        prevBtn.className = 'rpc-arrow rpc-arrow-prev';
        prevBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
        prevBtn.addEventListener('click', () => { body.scrollBy({ left: -200, behavior: 'smooth' }); });

        const nextBtn = document.createElement('button');
        nextBtn.className = 'rpc-arrow rpc-arrow-next';
        nextBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
        nextBtn.addEventListener('click', () => { body.scrollBy({ left: 200, behavior: 'smooth' }); });

        outer.appendChild(prevBtn);
        outer.appendChild(nextBtn);

        // Render full-image cards
        recent.forEach(item => {
            const card = document.createElement('article');
            card.className = 'rpc-recent-card';
            card.innerHTML = `
                <img class="lazy"
                     src="/assets/images/placeholder.svg"
                     data-src="${item.image}"
                     alt="${item.name}">
                <div class="rpc-recent-overlay">
                    <span class="rpc-r-name">${item.name}</span>
                    <span class="rpc-r-price">${item.price} ج.م</span>
                </div>
            `;
            card.addEventListener('click', () => this._onNavigate(item));
            body.appendChild(card);
        });
    }


    // ── Trending ──────────────────────────────────────────────────────────────
    async _mountTrendingRow() {
        const section = this._buildSection({
            id:       'rpc-trending',
            title:    '🔥 الأكثر مبيعاً',
            subtitle: 'منتجات تحظى بإقبال كبير هذا الأسبوع',
            seeAll:   '/pages/catalog.html?orderby=popularity',
        });
        this._root.appendChild(section);

        const scrollRow = section.querySelector('.rpc-scroll-row');
        if (!scrollRow) return;

        try {
            const products = await RecommendationService.getTrending(this.seed, { limit: 8 });
            if (products.length === 0) { section.remove(); return; }
            this._renderCards(scrollRow, products);
        } catch {
            section.remove();
        }
    }

    // ── Builders ──────────────────────────────────────────────────────────────
    _buildSection({ id, title, subtitle, seeAll }) {
        const section = document.createElement('section');
        section.className = 'rpc-section';
        section.id        = id;

        const header = document.createElement('div');
        header.className  = 'rpc-header';
        header.innerHTML = `
            <div>
                <h2 class="rpc-title">${title}</h2>
                ${subtitle ? `<p class="rpc-subtitle">${subtitle}</p>` : ''}
            </div>
            ${seeAll ? `<a href="${seeAll}" data-link class="see-all-link">عرض الكل <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(180deg)"><polyline points="9 18 15 12 9 6"/></svg></a>` : ''}
        `;

        // Skeleton loading state
        const skeleton = document.createElement('div');
        skeleton.className = 'rpc-skeleton-row';
        skeleton.innerHTML = [1,2,3,4,5].map(() => `
            <div class="rpc-skeleton-card">
                <div class="rpc-skeleton-img"></div>
                <div class="rpc-skeleton-body">
                    <div class="rpc-skeleton-line" style="width:40%"></div>
                    <div class="rpc-skeleton-line" style="width:80%"></div>
                    <div class="rpc-skeleton-line" style="width:55%"></div>
                </div>
            </div>
        `).join('');

        // Will be replaced by actual content
        const scrollRow = document.createElement('div');
        scrollRow.className = 'rpc-scroll-row';
        scrollRow.appendChild(skeleton);

        section.appendChild(header);
        section.appendChild(scrollRow);
        return section;
    }

    _renderCards(scrollRow, products) {
        scrollRow.innerHTML = '';  // remove skeleton
        products.forEach(product => scrollRow.appendChild(this._buildCard(product)));
    }

    _buildCard(product) {
        const card = document.createElement('article');
        card.className = 'rpc-card';
        card.setAttribute('aria-label', product.name);

        // Image wrapper
        const imgWrap = document.createElement('div');
        imgWrap.className = 'rpc-card-img-wrap';

        const img = document.createElement('img');
        img.className   = 'rpc-card-img lazy';
        img.src         = '/assets/images/placeholder.svg';
        img.dataset.src = product.image;
        img.alt         = product.name;
        img.decoding    = 'async';
        imgWrap.appendChild(img);

        // Badges
        if (product.onSale) {
            const badge = document.createElement('span');
            badge.className   = 'rpc-badge-sale';
            badge.textContent = 'تخفيض';
            imgWrap.appendChild(badge);
        }
        if (product.reason) {
            const reason = document.createElement('span');
            reason.className   = 'rpc-badge-reason';
            reason.textContent = product.reason;
            imgWrap.appendChild(reason);
        }

        // Quick-add button
        const quickAdd = document.createElement('button');
        quickAdd.className   = 'rpc-quick-add';
        quickAdd.textContent = product.inStock ? '+ أضف للسلة' : 'نفذ المخزون';
        quickAdd.disabled    = !product.inStock;
        quickAdd.addEventListener('click', (e) => {
            e.stopPropagation();
            try {
                this._onAddToCart(product);
                quickAdd.textContent = '✅ تمت الإضافة';
                setTimeout(() => { quickAdd.textContent = '+ أضف للسلة'; }, 1500);
            } catch (err) {
                quickAdd.textContent = `❌ ${err.message}`;
                setTimeout(() => { quickAdd.textContent = '+ أضف للسلة'; }, 2500);
            }
        });
        imgWrap.appendChild(quickAdd);

        // Body
        const body = document.createElement('div');
        body.className = 'rpc-card-body';

        const cat = document.createElement('p');
        cat.className   = 'rpc-card-cat';
        cat.textContent = product.categories[0]?.name ?? '';

        const name = document.createElement('p');
        name.className   = 'rpc-card-name';
        name.textContent = product.name;

        const priceWrap = document.createElement('div');
        priceWrap.className = 'rpc-card-price';
        if (product.salePrice) {
            priceWrap.innerHTML = `
                <span class="rpc-price-sale">${product.salePrice} ج.م</span>
                <span class="rpc-price-reg">${product.regularPrice} ج.م</span>
            `;
        } else {
            priceWrap.innerHTML = `<span>${product.price} ج.م</span>`;
        }

        // Score bar (visual relevance indicator — subtle, 2px height)
        const scoreBar = document.createElement('div');
        scoreBar.className = 'rpc-score-bar';
        scoreBar.style.width = `${Math.min(product.score, 100)}%`;

        body.appendChild(cat);
        body.appendChild(name);
        body.appendChild(priceWrap);
        body.appendChild(scoreBar);

        card.appendChild(imgWrap);
        card.appendChild(body);

        // Navigate to product on click (excluding quick-add btn area)
        card.addEventListener('click', (e) => {
            if (e.target.closest('.rpc-quick-add')) return;
            this._onNavigate(product);
        });

        return card;
    }

    _buildScrollPlaceholder(section) {
        const row = document.createElement('div');
        row.className = 'rpc-scroll-row';
        section.appendChild(row);
        return row;
    }
}
