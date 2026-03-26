/**
 * Search View — Full Search Results Page
 * File: src/features/search/SearchView.js
 *
 * Responsibilities:
 *   - Render the full search results page (URL: /search?q=...)
 *   - Advanced filter sidebar: category, price range, tags
 *   - Sortable results grid with highlighted names
 *   - Pagination (page-by-page)
 *   - Reactive: filters update results without page reload
 *   - Uses SearchDropdown in the page header re-search input
 *
 * DOES NOT:
 *   - Call API directly
 *   - Contain business logic — delegates fully to SearchService
 */

import { SearchService, SearchQuery } from './SearchService.js';
import SearchDropdown                 from './SearchDropdown.js';
import CartService                    from '../../services/cart.service.js';
import { initLazyImages }             from '../../utils/lazyImage.js';
import { batchDOM }                   from '../../utils/performance.js';

const CSS_ID = 'sv-css';
const CSS = `
/* ── Page layout ─────────────────────────────────────── */
.sv-root {
    display: grid;
    grid-template-columns: 1fr;
    gap: 2rem;
    padding-bottom: 5rem;
}
@media(min-width: 900px) {
    .sv-root { grid-template-columns: 260px 1fr; }
}

/* ── Breadcrumb / header ─────────────────────────────── */
.sv-header       { grid-column: 1 / -1; }
.sv-query-label  { font-size: 1.5rem; font-weight: 800; margin-bottom: .25rem; }
.sv-query-label span { color: var(--clr-accent, #6366f1); }
.sv-result-count { font-size: .82rem; color: var(--clr-text-muted, #a1a1aa); }

/* Re-search input */
.sv-search-bar {
    margin-top: 1rem;
    display: flex;
    gap: .5rem;
}
.sv-search-input {
    flex: 1;
    border: 1.5px solid var(--clr-border, #e5e5e5);
    border-radius: 12px;
    padding: .6rem 1rem;
    font-size: .9rem;
    background: var(--clr-surface, #fff);
    color: inherit;
    font-family: inherit;
    transition: border-color .15s ease, box-shadow .15s ease;
    outline: none;
    width: auto;
}
.sv-search-input:focus {
    border-color: var(--clr-accent, #6366f1);
    box-shadow: 0 0 0 3px rgba(99,102,241,.18);
}

/* ── Filter Sidebar ──────────────────────────────────── */
.sv-sidebar {
    background: var(--clr-surface, #fff);
    border: 1px solid var(--clr-border, #e5e5e5);
    border-radius: 16px;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    align-self: start;
    position: sticky;
    top: 88px;
}

.sv-filter-section {}
.sv-filter-title {
    font-size: .78rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .07em;
    color: var(--clr-text-muted, #a1a1aa);
    margin-bottom: .6rem;
}

/* Category pills */
.sv-cat-list  { list-style: none; display: flex; flex-direction: column; gap: .3rem; }
.sv-cat-item  {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: .35rem .5rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: .83rem;
    font-weight: 600;
    transition: background .12s ease, color .12s ease;
}
.sv-cat-item:hover,
.sv-cat-item.active {
    background: rgba(99,102,241,.1);
    color: var(--clr-accent, #6366f1);
}
.sv-cat-count {
    font-size: .7rem;
    font-weight: 400;
    color: var(--clr-text-muted, #a1a1aa);
    font-family: 'Outfit', sans-serif;
}

/* Price range inputs */
.sv-price-row { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
.sv-price-row input {
    border: 1.5px solid var(--clr-border, #e5e5e5);
    border-radius: 8px;
    padding: .4rem .6rem;
    font-size: .8rem;
    font-family: 'Outfit', sans-serif;
    background: transparent;
    color: inherit;
    text-align: center;
    width: 100%;
    outline: none;
    transition: border-color .12s;
}
.sv-price-row input:focus { border-color: var(--clr-accent, #6366f1); }

/* Apply filter button */
.sv-apply-btn {
    width: 100%;
    padding: .5rem;
    border-radius: 8px;
    border: none;
    background: var(--clr-accent, #6366f1);
    color: #fff;
    font-weight: 700;
    font-size: .82rem;
    font-family: inherit;
    cursor: pointer;
    margin-top: .5rem;
    transition: background .12s ease, transform .15s cubic-bezier(.34,1.56,.64,1);
}
.sv-apply-btn:hover { background: var(--clr-accent-light, #818cf8); transform: scale(1.02); }

/* Clear filters */
.sv-clear-btn {
    background: none;
    border: none;
    font-size: .78rem;
    color: var(--clr-text-muted, #a1a1aa);
    cursor: pointer;
    font-family: inherit;
    padding: 0;
    text-decoration: underline;
    text-align: center;
    width: 100%;
}
.sv-clear-btn:hover { color: var(--clr-error, #ef4444); }

/* ── Toolbar (sort + view toggle) ────────────────────── */
.sv-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: .5rem;
    margin-bottom: 1rem;
}
.sv-sort-select {
    border: 1.5px solid var(--clr-border, #e5e5e5);
    border-radius: 10px;
    padding: .4rem .9rem;
    font-size: .82rem;
    font-family: inherit;
    background: var(--clr-surface, #fff);
    color: inherit;
    cursor: pointer;
    width: auto;
    outline: none;
}

/* ── Results Grid ─────────────────────────────────────── */
.sv-results-area {}

.sv-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 1.25rem;
}

/* Result card */
.sv-card {
    background: var(--clr-surface, #fff);
    border: 1px solid var(--clr-border, #e5e5e5);
    border-radius: 14px;
    overflow: hidden;
    cursor: pointer;
    transition: transform .22s cubic-bezier(.34,1.56,.64,1), box-shadow .22s ease;
}
.sv-card:hover { transform: translateY(-4px); box-shadow: 0 12px 32px rgba(0,0,0,.1); }

.sv-card-img-wrap {
    aspect-ratio: 3/4;
    overflow: hidden;
    position: relative;
    background: var(--clr-surface-2, #f5f5f5);
}
.sv-card-img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s ease; }
.sv-card:hover .sv-card-img { transform: scale(1.06); }

.sv-card-sale {
    position: absolute;
    top: .5rem;
    inset-inline-start: .5rem;
    background: #ef4444;
    color: #fff;
    font-size: .65rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
}

.sv-card-body { padding: .75rem; }
.sv-card-cat  { font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--clr-accent, #6366f1); margin-bottom: .2rem; }
.sv-card-name {
    font-size: .82rem;
    font-weight: 600;
    line-height: 1.3;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    margin-bottom: .5rem;
}
.sv-card-name mark {
    background: rgba(99,102,241,.15);
    color: var(--clr-accent, #6366f1);
    font-weight: 700;
    border-radius: 2px;
}
.sv-card-price { font-size: .85rem; font-weight: 800; font-family: 'Outfit', sans-serif; display: flex; gap: .4rem; align-items: baseline; }
.sv-price-sale { color: #ef4444; }
.sv-price-reg  { font-size: .72rem; font-weight: 400; text-decoration: line-through; color: var(--clr-text-muted, #a1a1aa); }

.sv-card-add-btn {
    width: 100%;
    margin-top: .6rem;
    padding: .4rem;
    border-radius: 8px;
    border: 1.5px solid var(--clr-accent, #6366f1);
    background: transparent;
    color: var(--clr-accent, #6366f1);
    font-size: .76rem;
    font-weight: 700;
    font-family: inherit;
    cursor: pointer;
    transition: background .12s ease, color .12s ease, transform .15s cubic-bezier(.34,1.56,.64,1);
}
.sv-card-add-btn:hover { background: var(--clr-accent, #6366f1); color: #fff; transform: scale(1.02); }

/* ── Pagination ──────────────────────────────────────── */
.sv-pagination {
    display: flex;
    justify-content: center;
    gap: .4rem;
    margin-top: 2.5rem;
    flex-wrap: wrap;
}
.sv-page-btn {
    width: 38px; height: 38px;
    border-radius: 10px;
    border: 1.5px solid var(--clr-border, #e5e5e5);
    background: var(--clr-surface, #fff);
    color: inherit;
    font-size: .82rem;
    font-weight: 700;
    font-family: 'Outfit', sans-serif;
    cursor: pointer;
    transition: background .12s ease, border-color .12s ease, color .12s ease, transform .15s cubic-bezier(.34,1.56,.64,1);
}
.sv-page-btn:hover   { border-color: var(--clr-accent, #6366f1); transform: scale(1.05); }
.sv-page-btn.active  { background: var(--clr-accent, #6366f1); border-color: transparent; color: #fff; }
.sv-page-btn:disabled { opacity: .35; cursor: not-allowed; transform: none; }

/* ── States ──────────────────────────────────────────── */
.sv-empty {
    grid-column: 1 / -1;
    padding: 5rem 1rem;
    text-align: center;
    color: var(--clr-text-muted, #a1a1aa);
}
.sv-empty-icon { font-size: 3.5rem; margin-bottom: 1rem; }
.sv-empty h3   { font-size: 1.1rem; margin-bottom: .5rem; color: var(--clr-text-main); }

/* Skeleton grid while loading */
.sv-skeleton-card {
    border-radius: 14px;
    overflow: hidden;
    background: var(--clr-surface, #fff);
    border: 1px solid var(--clr-border, #e5e5e5);
}
.sv-skeleton-img-area {
    aspect-ratio: 3/4;
    background: var(--gradient-skeleton, #e5e5e5);
    background-size: 200% 100%;
    animation: shimmer 1.5s ease-in-out infinite;
}
@keyframes shimmer { 0%{ background-position:-200% center } 100%{ background-position:200% center } }
.sv-skeleton-body { padding: .75rem; display: flex; flex-direction: column; gap: .4rem; }
.sv-skeleton-line {
    height: .75rem;
    border-radius: 999px;
    background: var(--gradient-skeleton, #e5e5e5);
    background-size: 200% 100%;
    animation: shimmer 1.5s ease-in-out infinite;
}
`;

export default class SearchView {
    /**
     * @param {Element} container   - The router mount point
     * @param {Object}  params      - URL params passed by Router (e.g. {})
     */
    constructor(container, params = {}) {
        this.container = container;
        this.params    = params;

        // View-level state (not in global store — query params are transient UI state)
        this._currentQuery    = null;
        this._categories      = [];
        this._currentPage     = 1;
        this._activeCategory  = null;
        this._minPrice        = null;
        this._maxPrice        = null;
        this._sort            = 'date';
        this._sortOrder       = 'desc';

        this._dropdown        = null;   // SearchDropdown instance
        this._cleanupFns      = [];
    }

    // ── Lifecycle ────────────────────────────────────────────────────────────
    async mount() {
        this._injectCSS();

        // Parse query from URL (?q=...)
        const urlQ = new URLSearchParams(window.location.search).get('q') ?? '';

        this._renderShell(urlQ);

        // Load categories for sidebar
        this._categories = await SearchService.getCategories();
        this._renderSidebar();

        // Mount the re-search dropdown
        const inputEl = this.container.querySelector('#sv-search-input');
        if (inputEl) {
            this._dropdown = new SearchDropdown({
                inputEl,
                onSelect:  (result) => this._navigateToProduct(result),
                onSearch:  (query)  => this._applySearch(query),
            });
            this._dropdown.mount();
        }

        // Run initial search if URL had a query
        if (urlQ) {
            await this._runSearch(urlQ);
        } else {
            this._renderEmpty(null);
        }
    }

    destroy() {
        this._dropdown?.destroy();
        this._cleanupFns.forEach(fn => fn());
        SearchService.abort();
    }

    // ── Shell Structure ───────────────────────────────────────────────────────
    _renderShell(initialQuery) {
        this.container.innerHTML = '';

        const root = document.createElement('div');
        root.className = 'container mt-8';

        const inner = document.createElement('div');
        inner.className = 'sv-root';
        inner.id        = 'sv-root';

        // Page header
        const header = document.createElement('div');
        header.className = 'sv-header';
        header.innerHTML = `
            <h1 class="sv-query-label">
                نتائج البحث ${initialQuery ? `عن <span>"${initialQuery}"</span>` : ''}
            </h1>
            <p class="sv-result-count" id="sv-count"></p>
            <div class="sv-search-bar">
                <input
                    id="sv-search-input"
                    class="sv-search-input"
                    type="search"
                    placeholder="ابحث عن منتج، تصنيف، أو ماركة..."
                    value="${initialQuery}"
                    autocomplete="off"
                    spellcheck="false"
                    aria-label="بحث عن منتجات"
                >
            </div>
        `;

        // Sidebar placeholder (filled by _renderSidebar)
        const sidebar = document.createElement('aside');
        sidebar.className = 'sv-sidebar';
        sidebar.id        = 'sv-sidebar';

        // Main area
        const main = document.createElement('div');
        main.className = 'sv-results-area';
        main.id        = 'sv-main';

        inner.appendChild(header);
        inner.appendChild(sidebar);
        inner.appendChild(main);
        root.appendChild(inner);
        this.container.appendChild(root);
    }

    // ── Sidebar ───────────────────────────────────────────────────────────────
    _renderSidebar() {
        const sidebar = this.container.querySelector('#sv-sidebar');
        if (!sidebar) return;

        sidebar.innerHTML = '';

        // ── Category filter ────────────────────────────────────────
        if (this._categories.length > 0) {
            const catSection = document.createElement('div');
            catSection.className = 'sv-filter-section';
            catSection.innerHTML = `<div class="sv-filter-title">التصنيفات</div>`;

            const list = document.createElement('ul');
            list.className = 'sv-cat-list';

            // "All" option
            const allItem = this._buildCatItem('كل التصنيفات', null, null);
            list.appendChild(allItem);

            this._categories.slice(0, 10).forEach(cat => {
                list.appendChild(this._buildCatItem(cat.name, cat.slug, cat.count));
            });

            catSection.appendChild(list);
            sidebar.appendChild(catSection);
        }

        // ── Price range filter ──────────────────────────────────────
        const priceSection = document.createElement('div');
        priceSection.className = 'sv-filter-section';
        priceSection.innerHTML = `
            <div class="sv-filter-title">نطاق السعر (ج.م)</div>
            <div class="sv-price-row">
                <input type="number" id="sv-min-price" placeholder="من" min="0" value="${this._minPrice ?? ''}">
                <input type="number" id="sv-max-price" placeholder="إلى" min="0" value="${this._maxPrice ?? ''}">
            </div>
        `;

        const applyBtn = document.createElement('button');
        applyBtn.className   = 'sv-apply-btn';
        applyBtn.textContent = 'تطبيق السعر';
        applyBtn.addEventListener('click', () => {
            const min = parseInt(priceSection.querySelector('#sv-min-price').value || '0', 10);
            const max = parseInt(priceSection.querySelector('#sv-max-price').value || '0', 10);
            this._minPrice = min || null;
            this._maxPrice = max || null;
            this._currentPage = 1;
            this._runSearch(this._currentQuery);
        });
        priceSection.appendChild(applyBtn);

        sidebar.appendChild(priceSection);

        // ── Clear all ───────────────────────────────────────────────
        const clearBtn = document.createElement('button');
        clearBtn.className   = 'sv-clear-btn';
        clearBtn.textContent = 'إعادة ضبط الفلاتر';
        clearBtn.addEventListener('click', () => {
            this._activeCategory = null;
            this._minPrice       = null;
            this._maxPrice       = null;
            this._currentPage    = 1;
            this._renderSidebar();
            this._runSearch(this._currentQuery);
        });
        sidebar.appendChild(clearBtn);
    }

    _buildCatItem(name, slug, count) {
        const li = document.createElement('li');
        li.className = `sv-cat-item ${this._activeCategory === slug ? 'active' : ''}`;
        li.innerHTML = `${name} ${count !== null ? `<span class="sv-cat-count">${count}</span>` : ''}`;
        li.addEventListener('click', () => {
            this._activeCategory = slug;
            this._currentPage    = 1;
            this._renderSidebar();
            this._runSearch(this._currentQuery);
        });
        return li;
    }

    // ── Main Results Area ─────────────────────────────────────────────────────
    _renderMain(results, query, total, totalPages) {
        const main = this.container.querySelector('#sv-main');
        if (!main) return;

        main.innerHTML = '';

        // Toolbar
        const toolbar = this._buildToolbar();
        main.appendChild(toolbar);

        // Grid
        const grid = document.createElement('div');
        grid.className = 'sv-grid stagger-children';

        if (results.length === 0) {
            grid.appendChild(this._buildEmptyState(query));
        } else {
            results.forEach(result => grid.appendChild(this._buildCard(result, query)));
        }

        main.appendChild(grid);

        // Pagination
        if (totalPages > 1) {
            main.appendChild(this._buildPagination(totalPages));
        }

        // Update count label
        batchDOM(() => {
            const countEl = this.container.querySelector('#sv-count');
            if (countEl) countEl.textContent = `${total}+ نتيجة`;

            const titleSpan = this.container.querySelector('.sv-query-label span');
            if (titleSpan && query) titleSpan.textContent = `"${query}"`;
        });

        // Activate lazy loading for images in the new grid
        initLazyImages(main);
    }

    _buildToolbar() {
        const bar = document.createElement('div');
        bar.className = 'sv-toolbar';

        const label = document.createElement('span');
        label.style.fontSize = '.82rem';
        label.style.color    = 'var(--clr-text-muted)';
        label.textContent    = 'ترتيب حسب:';

        const select = document.createElement('select');
        select.className = 'sv-sort-select';
        const options = [
            { value: 'date|desc',        label: 'الأحدث أولاً'    },
            { value: 'price|asc',        label: 'السعر: الأقل أولاً' },
            { value: 'price|desc',       label: 'السعر: الأعلى أولاً' },
            { value: 'popularity|desc',  label: 'الأكثر مبيعاً'   },
            { value: 'rating|desc',      label: 'الأعلى تقييماً'  },
        ];
        options.forEach(opt => {
            const o = document.createElement('option');
            o.value     = opt.value;
            o.textContent = opt.label;
            o.selected  = `${this._sort}|${this._sortOrder}` === opt.value;
            select.appendChild(o);
        });
        select.addEventListener('change', () => {
            const [orderby, order] = select.value.split('|');
            this._sort      = orderby;
            this._sortOrder = order;
            this._currentPage = 1;
            this._runSearch(this._currentQuery);
        });

        bar.appendChild(label);
        bar.appendChild(select);
        return bar;
    }

    _buildCard(result, query) {
        const card = document.createElement('article');
        card.className = 'sv-card reveal';

        // Image
        const imgWrap = document.createElement('a');
        imgWrap.className = 'sv-card-img-wrap';
        imgWrap.href      = `/product/${result.id}`;
        imgWrap.setAttribute('data-link', '');

        const img = document.createElement('img');
        img.className    = 'sv-card-img lazy';
        img.src          = '/assets/images/placeholder.svg';
        img.dataset.src  = result.image;
        img.alt          = result.name;
        img.decoding     = 'async';
        imgWrap.appendChild(img);

        if (result.onSale) {
            const badge = document.createElement('span');
            badge.className   = 'sv-card-sale';
            badge.textContent = 'تخفيض';
            imgWrap.appendChild(badge);
        }

        // Body
        const body = document.createElement('div');
        body.className = 'sv-card-body';

        const cat = document.createElement('p');
        cat.className   = 'sv-card-cat';
        cat.textContent = result.categories[0]?.name ?? '';

        // Name with highlighted match
        const nameEl = document.createElement('p');
        nameEl.className = 'sv-card-name';
        const segments = SearchService.highlightSegments(result.name, query ?? '');
        segments.forEach(seg => {
            if (seg.highlight) {
                const mark = document.createElement('mark');
                mark.textContent = seg.text;
                nameEl.appendChild(mark);
            } else {
                nameEl.appendChild(document.createTextNode(seg.text));
            }
        });

        const price = document.createElement('div');
        price.className = 'sv-card-price';
        if (result.salePrice) {
            price.innerHTML = `
                <span class="sv-price-sale">${result.salePrice} ج.م</span>
                <span class="sv-price-reg">${result.regularPrice} ج.م</span>
            `;
        } else {
            price.innerHTML = `<span>${result.price} ج.م</span>`;
        }

        const addBtn = document.createElement('button');
        addBtn.className   = 'sv-card-add-btn';
        addBtn.textContent = '+ أضف للسلة';
        addBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            try {
                CartService.addToCart({ ...result, inStock: result.inStock }, 1, 'M');
                addBtn.textContent = '✅ تمت الإضافة';
                setTimeout(() => { addBtn.textContent = '+ أضف للسلة'; }, 1800);
            } catch (err) {
                addBtn.textContent = `❌ ${err.message}`;
                setTimeout(() => { addBtn.textContent = '+ أضف للسلة'; }, 2500);
            }
        });

        body.appendChild(cat);
        body.appendChild(nameEl);
        body.appendChild(price);
        body.appendChild(addBtn);

        card.appendChild(imgWrap);
        card.appendChild(body);

        card.addEventListener('click', (e) => {
            if (e.target.closest('.sv-card-add-btn')) return;
            window.location.href = `/pages/product.html?id=${result.id}`;
        });

        return card;
    }

    _buildPagination(totalPages) {
        const nav = document.createElement('div');
        nav.className = 'sv-pagination';

        const prevBtn = document.createElement('button');
        prevBtn.className = 'sv-page-btn';
        prevBtn.textContent = '→';
        prevBtn.disabled = this._currentPage <= 1;
        prevBtn.addEventListener('click', () => this._goToPage(this._currentPage - 1));

        const nextBtn = document.createElement('button');
        nextBtn.className = 'sv-page-btn';
        nextBtn.textContent = '←';
        nextBtn.disabled = this._currentPage >= totalPages;
        nextBtn.addEventListener('click', () => this._goToPage(this._currentPage + 1));

        nav.appendChild(prevBtn);

        const maxShown = 7;
        for (let p = 1; p <= Math.min(totalPages, maxShown); p++) {
            const btn = document.createElement('button');
            btn.className = `sv-page-btn ${p === this._currentPage ? 'active' : ''}`;
            btn.textContent = p;
            btn.addEventListener('click', () => this._goToPage(p));
            nav.appendChild(btn);
        }

        if (totalPages > maxShown) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '...';
            ellipsis.style.cssText = 'display:flex;align-items:center;padding:0 .25rem;color:var(--clr-text-muted)';
            nav.appendChild(ellipsis);
        }

        nav.appendChild(nextBtn);
        return nav;
    }

    _buildEmptyState(query) {
        const el = document.createElement('div');
        el.className = 'sv-empty';
        el.innerHTML = `
            <div class="sv-empty-icon">🔍</div>
            <h3>لا توجد نتائج</h3>
            <p>لم نجد منتجات مطابقة لـ "${query ?? 'بحثك'}". جرّب مصطلحاً مختلفاً أو أعد ضبط الفلاتر.</p>
        `;
        return el;
    }

    _renderLoading() {
        const main = this.container.querySelector('#sv-main');
        if (!main) return;
        main.innerHTML = `
            <div class="sv-toolbar" style="height:44px; background:var(--clr-surface); border-radius:10px; animation:shimmer 1.4s ease infinite; background-size:200% 100%;"></div>
            <div class="sv-grid" style="margin-top:1rem;">
                ${Array.from({ length: 6 }, () => `
                    <div class="sv-skeleton-card">
                        <div class="sv-skeleton-img-area"></div>
                        <div class="sv-skeleton-body">
                            <div class="sv-skeleton-line" style="width:40%"></div>
                            <div class="sv-skeleton-line" style="width:80%"></div>
                            <div class="sv-skeleton-line" style="width:60%"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    _renderEmpty(query) {
        const main = this.container.querySelector('#sv-main');
        if (!main) return;
        main.innerHTML = '';
        main.appendChild(this._buildEmptyState(query));
    }

    // ── Actions ───────────────────────────────────────────────────────────────
    async _runSearch(query) {
        this._currentQuery = query ?? '';
        this._renderLoading();

        const searchQuery = new SearchQuery({
            query:    this._currentQuery,
            category: this._activeCategory,
            minPrice: this._minPrice,
            maxPrice: this._maxPrice,
            orderby:  this._sort,
            order:    this._sortOrder,
            page:     this._currentPage,
            perPage:  20,
        });

        // Update browser URL for bookmarkability (no full reload)
        const url = new URL(window.location.href);
        if (this._currentQuery) url.searchParams.set('q', this._currentQuery);
        else url.searchParams.delete('q');
        window.history.replaceState({}, '', url.toString());

        try {
            const { results, total, totalPages } = await SearchService.search(searchQuery);
            this._renderMain(results, this._currentQuery, total, totalPages);
        } catch (err) {
            if (err.name === 'AbortError') return;
            this._renderEmpty(this._currentQuery);
        }
    }

    _applySearch(query) {
        this._currentPage = 1;
        this._runSearch(query);
    }

    _goToPage(page) {
        this._currentPage = page;
        this._runSearch(this._currentQuery);
        this.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    _navigateToProduct(result) {
        window.location.href = `/pages/product.html?id=${result.id}`;
    }

    // ── Helpers ───────────────────────────────────────────────────────────────
    _injectCSS() {
        if (document.getElementById(CSS_ID)) return;
        const style = document.createElement('style');
        style.id          = CSS_ID;
        style.textContent = CSS;
        document.head.appendChild(style);
    }
}
