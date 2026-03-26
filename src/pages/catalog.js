/**
 * catalog.js — Product catalogue page
 * File: src/pages/catalog.js
 *
 * Architecture:
 *  - Loads ALL products once then filters/sorts/paginates client-side
 *  - Gender filter via URL ?cat=men|women or via pills on page
 *  - 8 products per page with premium pagination
 *  - WooCommerce-ready: swap ENV.API_BASE_URL and ProductService auto-switches
 */
import ProductService  from '../services/product.service.js';
import CartService     from '../services/cart.service.js';
import WishlistService from '../services/wishlist.service.js';
import { initLazyImages } from '../utils/lazyImage.js';
import { debounce }       from '../utils/performance.js';

// ─────────────────────────────────────────────────────────────────────────────
// State
// ─────────────────────────────────────────────────────────────────────────────
let _allProducts = [];
let _query       = '';
let _sort        = 'date';
let _gender      = 'all';   // 'all' | 'men' | 'women'
let _loading     = false;
let _page        = 1;
const PER_PAGE   = 8;
let _isFirstRender = true;

try {
    const saved = JSON.parse(sessionStorage.getItem('nsj_catalog'));
    if (saved && (Date.now() - saved.ts < 3600000)) { // Valid for 1 hour
        _query = saved.q ?? '';
        _sort  = saved.s ?? 'date';
        _gender= saved.g ?? 'all';
        _page  = saved.p ?? 1;
    }
} catch(e) {}

// ─────────────────────────────────────────────────────────────────────────────
// DOM refs
// ─────────────────────────────────────────────────────────────────────────────
const grid       = document.getElementById('catalog-grid');
const countEl    = document.getElementById('products-count');
const titleEl    = document.getElementById('page-title');
const paginEl    = document.getElementById('catalog-pagination');

// ─────────────────────────────────────────────────────────────────────────────
// URL params  (cat=men | cat=women sets initial gender filter)
// ─────────────────────────────────────────────────────────────────────────────
const urlParams = new URLSearchParams(window.location.search);
const urlCat    = urlParams.get('cat') ?? urlParams.get('category') ?? '';
if (urlCat === 'men')   { _gender = 'men';   if (titleEl) titleEl.textContent = 'أزياء رجالي'; }
if (urlCat === 'women') { _gender = 'women'; if (titleEl) titleEl.textContent = 'أزياء حريمي'; }
_sort = urlParams.get('orderby') ?? 'date';

// ─────────────────────────────────────────────────────────────────────────────
// Gender → Arabic tag mapping
// ─────────────────────────────────────────────────────────────────────────────
const GENDER_TAG = { men: 'رجالي', women: 'حريمي' };

// ─────────────────────────────────────────────────────────────────────────────
// Sort labels
// ─────────────────────────────────────────────────────────────────────────────
const SORT_LABELS = {
    date:         'الأحدث',
    popularity:   'الأكثر مبيعاً',
    price:        'السعر: الأقل أولاً',
    'price-desc': 'السعر: الأعلى أولاً',
};

// ─────────────────────────────────────────────────────────────────────────────
// Custom sort dropdown
// ─────────────────────────────────────────────────────────────────────────────
function _initSortDropdown() {
    const trigger  = document.getElementById('sort-trigger');
    const labelEl  = document.getElementById('sort-label');
    const panel    = document.getElementById('sort-panel');
    const options  = panel?.querySelectorAll('[data-value]');
    if (!trigger || !panel) return;

    if (labelEl) labelEl.textContent = SORT_LABELS[_sort] ?? SORT_LABELS.date;
    options?.forEach(opt => opt.classList.toggle('active', opt.dataset.value === _sort));

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = panel.classList.toggle('open');
        trigger.setAttribute('aria-expanded', String(open));
    });

    options?.forEach(opt => {
        opt.addEventListener('click', () => {
            _sort = opt.dataset.value;
            _page = 1; // reset page on sort change
            if (labelEl) labelEl.textContent = SORT_LABELS[_sort];
            options.forEach(o => o.classList.toggle('active', o === opt));
            panel.classList.remove('open');
            trigger.setAttribute('aria-expanded', 'false');
            _render();
        });
    });

    document.addEventListener('click', (e) => {
        if (!trigger.contains(e.target) && !panel.contains(e.target)) {
            panel.classList.remove('open');
            trigger.setAttribute('aria-expanded', 'false');
        }
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Gender filter pills
// ─────────────────────────────────────────────────────────────────────────────
function _initGenderPills() {
    const pills = document.querySelectorAll('[data-gender]');
    pills.forEach(p => p.classList.toggle('active', p.dataset.gender === _gender));

    pills.forEach(pill => {
        pill.addEventListener('click', () => {
            _gender = pill.dataset.gender;
            _page = 1; // reset page on filter change
            pills.forEach(p => p.classList.toggle('active', p === pill));
            const titles = { all: 'جميع المنتجات', men: 'أزياء رجالي', women: 'أزياء حريمي' };
            if (titleEl) titleEl.textContent = titles[_gender] ?? 'جميع المنتجات';
            _render();
        });
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Search
// ─────────────────────────────────────────────────────────────────────────────
function _initSearch() {
    const searchIn = document.getElementById('search-input');
    if (!searchIn) return;
    if (_query) searchIn.value = _query; // Restore state
    const debouncedSearch = debounce((val) => {
        _query = val.trim().toLowerCase();
        _page = 1; // reset page on search
        _render();
    }, 280);
    searchIn.addEventListener('input', (e) => debouncedSearch(e.target.value));
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeletons
// ─────────────────────────────────────────────────────────────────────────────
function _renderSkeletons() {
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 8 }, () => `
    <div class="skeleton-card">
        <div class="skeleton-img"></div>
        <div style="padding:1rem;display:flex;flex-direction:column;gap:.5rem;">
            <div class="skeleton-text short"></div>
            <div class="skeleton-title"></div>
            <div class="skeleton-text" style="width:40%;margin-top:.5rem;"></div>
        </div>
    </div>`).join('');
}

// ─────────────────────────────────────────────────────────────────────────────
// Load all products once
// ─────────────────────────────────────────────────────────────────────────────
async function _loadAll() {
    if (_loading) return;
    _loading = true;
    try {
        _allProducts = await ProductService.getProducts({ per_page: 100 });
        _render();
    } catch (err) {
        console.error('[catalog] Failed to load products:', err);
        if (grid) grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:4rem 1rem;">
            <p style="color:var(--clr-error);font-size:1rem;">حدث خطأ أثناء تحميل المنتجات.</p>
            <button class="btn btn-outline" style="margin-top:1rem;"
                onclick="location.reload()">إعادة المحاولة</button>
        </div>`;
    } finally {
        _loading = false;
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Filter → Sort → Paginate → Render
// ─────────────────────────────────────────────────────────────────────────────
function _render() {
    if (!grid) return;

    let items = [..._allProducts];

    // 1. Gender filter (by tag: رجالي / حريمي)
    if (_gender !== 'all') {
        const tag = GENDER_TAG[_gender];
        items = items.filter(p =>
            (p.tags ?? []).some(t => t === tag || t.toLowerCase() === tag)
        );
    }

    // 2. Text search
    if (_query) {
        items = items.filter(p =>
            p.name.toLowerCase().includes(_query) ||
            (p.shortDesc ?? '').toLowerCase().includes(_query) ||
            (p.tags ?? []).some(t => t.toLowerCase().includes(_query)) ||
            (p.categories ?? []).some(c => c.name.toLowerCase().includes(_query))
        );
    }

    // 3. Sort
    switch (_sort) {
        case 'price':
            items.sort((a, b) => a.price - b.price); break;
        case 'price-desc':
            items.sort((a, b) => b.price - a.price); break;
        case 'popularity':
            items.sort((a, b) => (b.onSale ? 1 : 0) - (a.onSale ? 1 : 0) || b.id - a.id); break;
        default: // 'date'
            items.sort((a, b) => b.id - a.id);
    }

    // 4. Empty state
    if (!items.length) {
        const genderLabel = { men: 'رجالي', women: 'حريمي' }[_gender] ?? '';
        grid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:5rem 1rem;">
            <div style="font-size:3rem;margin-bottom:1rem;">🔍</div>
            <h3 style="margin:0 0 .5rem;color:var(--clr-text-main);">لا توجد نتائج</h3>
            <p style="color:var(--clr-text-muted);">
                ${_query ? `لا يوجد منتج يطابق "<strong>${_query}</strong>"` : `لا توجد منتجات ${genderLabel} حالياً`}
            </p>
            <button class="btn btn-outline" style="margin-top:1.5rem;"
                onclick="window.__catalogReset()">عرض جميع المنتجات</button>
        </div>`;
        if (countEl) countEl.textContent = '0 منتجات';
        _renderPagination(0, 0);
        return;
    }

    // 5. Paginate
    const totalPages = Math.ceil(items.length / PER_PAGE);
    if (_page > totalPages) _page = totalPages;
    if (_page < 1) _page = 1;

    const start     = (_page - 1) * PER_PAGE;
    const pageItems = items.slice(start, start + PER_PAGE);

    // 6. Render grid
    grid.innerHTML = pageItems.map(p => _card(p)).join('');
    if (countEl) countEl.textContent = `${items.length} منتج`;

    initLazyImages(grid);
    _bindCardActions();
    _renderPagination(items.length, totalPages);

    // Persist state
    try {
        sessionStorage.setItem('nsj_catalog', JSON.stringify({ q: _query, s: _sort, g: _gender, p: _page, ts: Date.now() }));
    } catch(e) {}

    // Smooth scroll to top of grid on page change
    if (!_isFirstRender && _page > 1) {
        grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (_isFirstRender) {
        setTimeout(() => {
            try {
                const sy = sessionStorage.getItem('nsj_scroll_y');
                if (sy) window.scrollTo({ top: parseInt(sy, 10), behavior: 'instant' });
            } catch(e) {}
        }, 80);
        _isFirstRender = false;
    }
}

window.addEventListener('scroll', debounce(() => {
    try { sessionStorage.setItem('nsj_scroll_y', window.scrollY); } catch(e){}
}, 150), { passive: true });

// ─────────────────────────────────────────────────────────────────────────────
// Pagination UI
// ─────────────────────────────────────────────────────────────────────────────
function _renderPagination(totalItems, totalPages) {
    if (!paginEl) return;
    if (totalPages <= 1) { paginEl.innerHTML = ''; return; }

    let html = '';

    // Prev button
    html += `<button class="pag-btn pag-prev ${_page <= 1 ? 'disabled' : ''}"
                data-page="${_page - 1}" ${_page <= 1 ? 'disabled' : ''} aria-label="الصفحة السابقة">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="15 18 9 12 15 6"/>
                </svg>
            </button>`;

    // Page numbers with ellipsis
    const pages = _getPageRange(_page, totalPages);
    pages.forEach(p => {
        if (p === '...') {
            html += `<span class="pag-dots">…</span>`;
        } else {
            html += `<button class="pag-btn pag-num ${p === _page ? 'active' : ''}"
                        data-page="${p}">${p}</button>`;
        }
    });

    // Next button
    html += `<button class="pag-btn pag-next ${_page >= totalPages ? 'disabled' : ''}"
                data-page="${_page + 1}" ${_page >= totalPages ? 'disabled' : ''} aria-label="الصفحة التالية">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6"/>
                </svg>
            </button>`;

    // Info
    const startNum = ((_page - 1) * PER_PAGE) + 1;
    const endNum   = Math.min(_page * PER_PAGE, totalItems);
    html += `<p class="pag-info">${startNum}–${endNum} من ${totalItems}</p>`;

    paginEl.innerHTML = html;

    // Bind clicks
    paginEl.querySelectorAll('.pag-btn:not(.disabled)').forEach(btn => {
        btn.addEventListener('click', () => {
            _page = parseInt(btn.dataset.page);
            _render();
        });
    });
}

function _getPageRange(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [];
    pages.push(1);
    if (current > 3) pages.push('...');
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
        pages.push(i);
    }
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
}

// Reset all filters
window.__catalogReset = () => {
    _query  = '';
    _gender = 'all';
    _page   = 1;
    const searchIn = document.getElementById('search-input');
    if (searchIn) searchIn.value = '';
    document.querySelectorAll('[data-gender]').forEach(p =>
        p.classList.toggle('active', p.dataset.gender === 'all')
    );
    if (titleEl) titleEl.textContent = 'جميع المنتجات';
    _render();
};

// ─────────────────────────────────────────────────────────────────────────────
// Card HTML
// ─────────────────────────────────────────────────────────────────────────────
function _card(p) {
    const price = p.salePrice
        ? `<span class="price-regular">${p.regularPrice} ج.م</span>
           <span class="price-sale">${p.salePrice} ج.م</span>`
        : `<span class="price-main">${p.price} ج.م</span>`;

    return `
    <article class="product-card" data-id="${p.id}">
        <div class="product-image" style="position:relative;">
            ${p.onSale ? `<span class="badge-sale">خصم</span>` : ''}
            <img class="lazy"
                 src="/assets/images/placeholder.svg"
                 data-src="${p.image}"
                 alt="${p.name}"
                 onerror="this.src='https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400&auto=format&fit=crop'"
                 style="width:100%;height:100%;object-fit:cover;">
            
            <!-- ⭐ Hint -->
            <div class="wishlist-hint" style="position:absolute;bottom:4px;left:50%;transform:translateX(-50%);
                        background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);padding:4px 8px;border-radius:12px;
                        color:#fff;font-size:0.65rem;font-weight:700;display:flex;align-items:center;gap:4px;
                        pointer-events:none;opacity:0.8;">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:#ef4444;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                اضغط مرتين للمفضلة
            </div>

            <div class="product-quick-overlay">
                <div class="quick-sizes">
                    ${['S','M','L','XL'].map(s =>
                        `<button class="quick-size-btn" data-size="${s}">${s}</button>`
                    ).join('')}
                </div>
                <button class="quick-add-btn btn-primary" data-id="${p.id}" style="border-radius:0;">+ أضف للسلة</button>
            </div>
        </div>
        <div class="product-details">
            <p class="product-category">${p.categories[0]?.name ?? ''}</p>
            <h3 class="product-title">${p.name}</h3>
            <div class="product-price">${price}</div>
        </div>
    </article>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Heart flash
// ─────────────────────────────────────────────────────────────────────────────
function _flashHeart() {
    if (!document.getElementById('_cat-heart-style')) {
        const s = document.createElement('style');
        s.id = '_cat-heart-style';
        s.textContent = `@keyframes _catHeartPop {
            0%   { opacity:1; transform:translate(-50%,-50%) scale(0); }
            50%  { opacity:1; transform:translate(-50%,-50%) scale(1.4); }
            100% { opacity:0; transform:translate(-50%,-50%) scale(1); }
        }`;
        document.head.appendChild(s);
    }
    const heart = document.createElement('div');
    heart.textContent = '❤️';
    heart.style.cssText = `position:fixed;top:50%;left:50%;
        transform:translate(-50%,-50%) scale(0);
        font-size:5rem;pointer-events:none;z-index:9999;
        animation:_catHeartPop .65s ease forwards;`;
    document.body.appendChild(heart);
    setTimeout(() => heart.remove(), 700);
}

// ─────────────────────────────────────────────────────────────────────────────
// Card interactions — event delegation (never duplicated)
// ─────────────────────────────────────────────────────────────────────────────
function _bindCardActions() {
    if (grid._delegated) return;
    grid._delegated = true;

    // Click delegation
    grid.addEventListener('click', async (e) => {
        const card = e.target.closest('.product-card');
        if (!card) return;
        const id      = parseInt(card.dataset.id);
        const product = _allProducts.find(p => p.id === id);

        if (e.target.closest('.quick-add-btn')) {
            e.stopPropagation();
            if (!product) return;
            const btn  = e.target.closest('.quick-add-btn');
            const size = card.querySelector('.quick-size-btn.active')?.dataset.size ?? 'M';
            try {
                btn.textContent = '...';
                btn.disabled = true;
                await CartService.addToCart(product, 1, size);
                btn.textContent = '✅ تمت الإضافة';
                setTimeout(() => { btn.textContent = '+ أضف للسلة'; btn.disabled = false; }, 1600);
            } catch {
                btn.textContent = 'نفذ من المخزون';
                btn.disabled = false;
            }
            return;
        }

        if (e.target.closest('.quick-size-btn')) {
            e.stopPropagation();
            card.querySelectorAll('.quick-size-btn').forEach(b => b.classList.remove('active'));
            e.target.closest('.quick-size-btn').classList.add('active');
            return;
        }

        window.location.href = `/pages/product.html?id=${id}`;
    });

    // Double-click → wishlist
    grid.addEventListener('dblclick', (e) => {
        const img = e.target.closest('.product-image img');
        if (!img) return;
        e.stopPropagation();
        const card = img.closest('.product-card');
        if (!card) return;
        const id = parseInt(card.dataset.id);
        if (!WishlistService.isInWishlist(id)) {
            WishlistService.addToWishlist(id);
            _flashHeart();
        }
    });

    // Double-tap → wishlist (mobile)
    const touchMap = new Map();
    grid.addEventListener('touchend', (e) => {
        const img = e.target.closest('.product-image img');
        if (!img) return;
        const card = img.closest('.product-card');
        if (!card) return;
        const id  = parseInt(card.dataset.id);
        const now = Date.now();
        if (now - (touchMap.get(id) ?? 0) < 300) {
            if (!WishlistService.isInWishlist(id)) {
                WishlistService.addToWishlist(id);
                _flashHeart();
            }
            touchMap.set(id, 0);
        } else {
            touchMap.set(id, now);
        }
    }, { passive: true });
}

// ─────────────────────────────────────────────────────────────────────────────
// Boot
// ─────────────────────────────────────────────────────────────────────────────
_initSortDropdown();
_initGenderPills();
_initSearch();
_renderSkeletons();
_loadAll();
