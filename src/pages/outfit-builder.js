/**
 * outfit-builder.js — Smart Outfit Builder Page
 * File: src/pages/outfit-builder.js
 *
 * Features:
 *  - All products always visible from all categories
 *  - Gender toggle only affects recommendation logic, not product visibility
 *  - Smart AI-style recommendations (highlight complementary items)
 *  - Occasion presets with gender-aware logic
 *  - Wardrobe completion
 *  - Smart size advisor
 */
import ProductService from '../services/product.service.js';
import CartService    from '../services/cart.service.js';
import { initLazyImages } from '../utils/lazyImage.js';

const root = document.getElementById('builder-root');

// ── Categories ────────────────────────────────────────────────────────
const ALL_CATS = [
    { key: 'all',          label: '🛍️ الكل' },
    { key: 'قمصان',        label: '👔 قمصان' },
    { key: 'تيشيرتات',     label: '👕 تيشيرتات' },
    { key: 'بناطيل',       label: '👖 بناطيل' },
    { key: 'فساتين',       label: '👗 فساتين' },
    { key: 'جاكيتات',      label: '🧥 جاكيتات' },
    { key: 'أحذية',        label: '👟 أحذية' },
    { key: 'حقائب',        label: '👜 حقائب' },
    { key: 'تنانير',       label: '🩳 تنانير' },
    { key: 'بدلات',        label: '🤵 بدلات' },
    { key: 'إكسسوارات',    label: '💍 إكسسوارات' },
    { key: 'عبايات',       label: '🧕 عبايات' },
    { key: 'ملابس نوم',    label: '🌙 ملابس نوم' },
];

// ── Occasion presets ──────────────────────────────────────────────────
const OCCASIONS = [
    { key: 'casual',    label: '☕ كاجوال',    tags: ['كاجوال', 'يومي', 'بيسيك', 'صيفي'] },
    { key: 'formal',    label: '💼 رسمي',      tags: ['رسمي', 'فاخر', 'كلاسيك'] },
    { key: 'outing',    label: '🌃 خروج',      tags: ['سهرة', 'أنيق', 'فاخر'] },
    { key: 'sporty',    label: '🏃 رياضي',     tags: ['رياضي', 'كاجوال', 'خفيف'] },
    { key: 'winter',    label: '❄️ شتوي',      tags: ['شتوي', 'جلد', 'صوف'] },
    { key: 'summer',    label: '☀️ صيفي',      tags: ['صيفي', 'خفيف', 'بحر'] },
];

// ── Complement map ────────────────────────────────────────────────────
const COMPLEMENT_MAP = {
    'قمصان':       ['بناطيل', 'أحذية', 'إكسسوارات'],
    'تيشيرتات':    ['بناطيل', 'أحذية', 'جاكيتات'],
    'بناطيل':      ['قمصان', 'تيشيرتات', 'أحذية'],
    'فساتين':      ['أحذية', 'حقائب', 'إكسسوارات'],
    'جاكيتات':     ['تيشيرتات', 'بناطيل', 'أحذية'],
    'أحذية':       ['بناطيل', 'قمصان', 'حقائب'],
    'حقائب':       ['فساتين', 'أحذية', 'إكسسوارات'],
    'تنانير':      ['قمصان', 'أحذية', 'حقائب'],
    'بدلات':       ['أحذية', 'إكسسوارات'],
    'إكسسوارات':   ['فساتين', 'قمصان'],
    'عبايات':      ['أحذية', 'حقائب', 'إكسسوارات'],
    'ملابس نوم':   [],
};

const GENDER_TAG = { men: 'رجالي', women: 'حريمي' };

// ── HTML ──────────────────────────────────────────────────────────────
root.innerHTML = `
<style>
    /* ── Layout ── */
    .ob-layout { display:grid; grid-template-columns:1fr 320px; gap:1.5rem; align-items:start; }
    @media(max-width:800px){
        .ob-layout{ grid-template-columns:1fr!important; }
        .ob-layout>div:last-child{ position:static!important; }
    }

    /* ── Top toolbar ── */
    .ob-toolbar {
        display:flex; align-items:center; gap:.6rem; flex-wrap:wrap;
        margin-bottom:1.25rem;
    }
    .ob-toolbar-group {
        display:flex; align-items:center; gap:.35rem;
        background:color-mix(in srgb, var(--clr-surface-2) 50%, transparent);
        border:1px solid var(--clr-border); border-radius:999px;
        padding:3px; flex-shrink:0;
    }
    .ob-toolbar-label {
        font-size:.72rem; font-weight:700; color:var(--clr-text-muted);
        padding-inline:8px; white-space:nowrap;
    }

    /* ── Gender toggle (compact pills) ── */
    .ob-gender-pill {
        padding:.35rem .7rem; border-radius:999px; border:none;
        background:transparent; color:var(--clr-text-muted);
        font-family:inherit; font-size:.74rem; font-weight:700;
        cursor:pointer; transition:all .2s ease; white-space:nowrap;
    }
    .ob-gender-pill:hover { color:var(--clr-text-main); }
    .ob-gender-pill.active {
        background:var(--clr-accent); color:#fff;
        box-shadow:0 2px 8px var(--accent-glow);
    }
    [data-theme="dark"] .ob-gender-pill.active { color:#0a0a0a; }

    /* ── Occasion pills ── */
    .ob-occasions { display:flex; gap:.35rem; flex-wrap:wrap; margin-bottom:1rem; }
    .ob-occ-btn {
        padding:.35rem .7rem; border-radius:999px;
        border:1.5px solid color-mix(in srgb, var(--clr-accent) 25%, var(--clr-border));
        background:transparent; color:var(--clr-text-muted);
        font-family:inherit; font-size:.72rem; font-weight:700;
        cursor:pointer; transition:all .2s ease; white-space:nowrap;
    }
    .ob-occ-btn:hover { border-color:var(--clr-accent); color:var(--clr-accent); }
    .ob-occ-btn.active {
        background:var(--clr-accent); color:#fff; border-color:var(--clr-accent);
        box-shadow:0 3px 10px var(--accent-glow);
    }
    [data-theme="dark"] .ob-occ-btn.active { color:#0a0a0a; }

    /* ── Category tabs ── */
    .ob-tabs { display:flex; gap:.3rem; flex-wrap:wrap; margin-bottom:1rem; }
    .ob-tab {
        padding:.3rem .7rem; border-radius:999px; border:1.5px solid var(--clr-border);
        background:transparent; color:var(--clr-text-muted);
        font-family:inherit; font-size:.72rem; font-weight:600; cursor:pointer;
        transition:all .2s ease; white-space:nowrap;
    }
    .ob-tab:hover { border-color:var(--clr-accent); color:var(--clr-accent); }
    .ob-tab.active { background:var(--clr-accent); color:#fff; border-color:var(--clr-accent); }
    [data-theme="dark"] .ob-tab.active { color:#0a0a0a; }

    /* ── Grid ── */
    .ob-grid {
        display:grid; grid-template-columns:repeat(auto-fill,minmax(145px,1fr)); gap:.7rem;
    }

    /* ── Product card ── */
    .ob-item {
        border-radius:12px; overflow:hidden; background:var(--clr-surface);
        border:2px solid var(--clr-border); cursor:pointer;
        transition:all .2s ease; position:relative;
    }
    .ob-item:hover { transform:translateY(-3px); box-shadow:0 8px 20px rgba(0,0,0,.1); }
    .ob-item.ob-selected {
        border-color:var(--clr-accent);
        box-shadow:0 0 0 2px color-mix(in srgb, var(--clr-accent) 25%, transparent);
    }
    .ob-item.ob-recommended {
        border-color:#f59e0b;
        box-shadow:0 0 0 2px rgba(245,158,11,.2), 0 4px 12px rgba(245,158,11,.1);
    }
    .ob-item.ob-recommended::after {
        content:'⭐ مقترح';
        position:absolute; top:5px; inset-inline-start:5px;
        background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff;
        font-size:.55rem; font-weight:800; padding:2px 7px; border-radius:999px;
        animation:pulse-rec 2s ease-in-out infinite;
    }
    @keyframes pulse-rec {
        0%,100% { box-shadow:0 0 0 0 rgba(245,158,11,.35); }
        50%     { box-shadow:0 0 0 5px transparent; }
    }
    .ob-item-img { aspect-ratio:3/4; overflow:hidden; background:var(--clr-surface-2); }
    .ob-item-img img { width:100%; height:100%; object-fit:cover; transition:transform .3s ease; }
    .ob-item:hover .ob-item-img img { transform:scale(1.06); }
    .ob-item-info { padding:.45rem .5rem; }
    .ob-item-name {
        font-size:.7rem; font-weight:700; margin:0 0 .1rem;
        overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    }
    .ob-item-price {
        font-size:.68rem; color:var(--clr-accent); font-weight:800; margin:0;
        font-family:var(--font-en);
    }
    .ob-item-status {
        font-size:.62rem; font-weight:700; text-align:center; margin:.2rem 0 0;
        transition:color .15s;
    }

    /* ── Recommendation toast ── */
    .ob-rec-toast {
        background:linear-gradient(135deg, rgba(245,158,11,.1), rgba(245,158,11,.05));
        border:1px solid rgba(245,158,11,.3); border-radius:10px;
        padding:.55rem .9rem; margin-bottom:.75rem; font-size:.76rem;
        font-weight:600; color:#b45309;
        animation:fade-up .3s ease both;
        display:flex; align-items:center; gap:.4rem;
    }
    [data-theme="dark"] .ob-rec-toast {
        background:linear-gradient(135deg, rgba(245,158,11,.08), rgba(245,158,11,.03));
        border-color:rgba(245,158,11,.2); color:#fbbf24;
    }

    /* ── Canvas sidebar ── */
    .ob-canvas-card {
        background:var(--clr-surface); border:1.5px solid var(--clr-border);
        border-radius:16px; padding:1rem; position:sticky; top:90px;
    }
    .ob-canvas-header {
        display:flex; justify-content:space-between; align-items:center;
        margin-bottom:.75rem; padding-bottom:.5rem;
        border-bottom:1px solid var(--clr-border);
    }
    .ob-canvas-title { margin:0; font-size:.92rem; font-weight:800; }
    .ob-canvas-count {
        background:var(--clr-surface-2); border-radius:999px; padding:.15rem .6rem;
        font-size:.72rem; font-weight:700;
    }
    .ob-canvas-item {
        display:flex; align-items:center; gap:.5rem;
        animation:fade-up .25s ease both;
        padding:.3rem 0;
    }
    .ob-canvas-item + .ob-canvas-item { border-top:1px solid color-mix(in srgb, var(--clr-border) 50%, transparent); }
    .ob-canvas-item img {
        width:38px; height:46px; object-fit:cover; border-radius:6px; flex-shrink:0;
    }
    .ob-canvas-item-name {
        font-size:.72rem; font-weight:700; margin:0;
        overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    }
    .ob-canvas-item-price {
        font-size:.68rem; color:var(--clr-accent); font-weight:800;
        margin:0; font-family:var(--font-en);
    }
    .ob-remove-btn {
        background:none; border:none; cursor:pointer; color:var(--clr-text-muted);
        font-size:.75rem; flex-shrink:0; padding:3px; border-radius:50%;
        transition:all .15s ease; width:24px; height:24px;
        display:flex; align-items:center; justify-content:center;
    }
    .ob-remove-btn:hover { background:rgba(239,68,68,.12); color:#ef4444; }

    /* ── Section dividers in canvas ── */
    .ob-section-divider {
        border-top:1px solid var(--clr-border); padding-top:.7rem; margin-top:.7rem;
    }
    .ob-section-label {
        font-weight:700; font-size:.76rem; margin:0 0 .35rem;
        display:flex; align-items:center; gap:.3rem;
    }

    /* ── Size row ── */
    .ob-size-row { display:flex; gap:.35rem; margin-top:.4rem; }
    .ob-size-row input {
        flex:1; padding:.4rem .6rem; border-radius:8px;
        border:1.5px solid var(--clr-border); background:var(--clr-surface);
        color:var(--clr-text-main); font-family:inherit; font-size:.78rem; outline:none;
    }
    .ob-size-row input:focus { border-color:var(--clr-accent); }

    /* ── Wardrobe ── */
    .ob-wardrobe-input {
        width:100%; padding:.5rem .7rem; border-radius:8px;
        border:1.5px solid var(--clr-border); background:var(--clr-surface);
        color:var(--clr-text-main); font-family:inherit; font-size:.78rem;
        outline:none; resize:none; min-height:50px;
    }
    .ob-wardrobe-input:focus { border-color:var(--clr-accent); }
</style>

<div class="ob-layout">
    <!-- LEFT: Products -->
    <div>
        <!-- Top toolbar: gender + occasions -->
        <div class="ob-toolbar">
            <!-- Gender toggle -->
            <div class="ob-toolbar-group">
                <span class="ob-toolbar-label">👤 إطلالة</span>
                <button class="ob-gender-pill active" data-gender="men" type="button">👔 رجالي</button>
                <button class="ob-gender-pill" data-gender="women" type="button">👗 حريمي</button>
            </div>

            <!-- Separator -->
            <span style="color:var(--clr-border);font-size:.8rem;">|</span>

            <!-- Occasions inline -->
            ${OCCASIONS.map(o => `
                <button class="ob-occ-btn" data-occ="${o.key}" type="button">${o.label}</button>
            `).join('')}
        </div>

        <!-- Recommendation toast -->
        <div id="ob-rec-toast" style="display:none"></div>

        <!-- Category filter tabs -->
        <div class="ob-tabs">
            ${ALL_CATS.map((cat, i) => `
                <button class="ob-tab${i===0?' active':''}" data-cat="${cat.key}" type="button">${cat.label}</button>
            `).join('')}
        </div>

        <!-- Product grid -->
        <div id="ob-grid" class="ob-grid">
            ${Array.from({length:8}, () => `
            <div class="skeleton-card">
                <div class="skeleton-img" style="aspect-ratio:3/4;"></div>
                <div style="padding:.5rem;display:flex;flex-direction:column;gap:.3rem;">
                    <div class="skeleton-title" style="height:.8rem;"></div>
                    <div class="skeleton-text short" style="height:.65rem;"></div>
                </div>
            </div>`).join('')}
        </div>
    </div>

    <!-- RIGHT: Canvas Sidebar -->
    <div>
        <div class="ob-canvas-card">
            <div class="ob-canvas-header">
                <h3 class="ob-canvas-title">✨ إطلالتك</h3>
                <span id="ob-count" class="ob-canvas-count">0 قطعة</span>
            </div>

            <div id="ob-canvas" style="min-height:60px;">
                <p id="ob-empty-msg" style="text-align:center;color:var(--clr-text-muted);font-size:.8rem;padding:1.5rem 0;">
                    اختر قطعاً لبدء إطلالتك ✨
                </p>
            </div>

            <!-- Total -->
            <div id="ob-total-wrap" style="display:none;border-top:1px solid var(--clr-border);padding-top:.6rem;margin-top:.5rem;margin-bottom:.5rem;">
                <div style="display:flex;justify-content:space-between;font-weight:800;font-size:.88rem;">
                    <span>الإجمالي</span>
                    <span id="ob-total" style="color:var(--clr-accent);font-family:var(--font-en);">0 ج.م</span>
                </div>
            </div>

            <!-- Actions -->
            <button id="ob-add-all" class="btn btn-primary btn-sm" style="width:100%;display:none;justify-content:center;">
                🛒 أضف الطقم للسلة
            </button>
            <button id="ob-clear" class="btn btn-ghost btn-sm" style="width:100%;margin-top:.3rem;display:none;font-size:.75rem;">
                🗑️ مسح الإطلالة
            </button>

            <!-- Size Advisor Mini -->
            <div class="ob-section-divider">
                <p class="ob-section-label">📏 دليل المقاسات</p>
                <div class="ob-size-row">
                    <input type="number" id="ob-height" placeholder="الطول (سم)">
                    <input type="number" id="ob-weight" placeholder="الوزن (كجم)">
                </div>
                <button id="ob-size-calc" class="btn btn-outline btn-sm" style="width:100%;margin-top:.4rem;justify-content:center;font-size:.74rem;">
                    احسب مقاسي
                </button>
                <p id="ob-size-result" style="display:none;margin:.4rem 0 0;text-align:center;font-weight:700;color:var(--clr-accent);font-size:.8rem;"></p>
            </div>

            <!-- Wardrobe completion -->
            <div class="ob-section-divider">
                <p class="ob-section-label">🗄️ كمّل من خزانتك</p>
                <textarea id="ob-wardrobe" class="ob-wardrobe-input" placeholder="عندي بنطلون جينز وحذاء أبيض..."></textarea>
                <button id="ob-wardrobe-btn" class="btn btn-primary btn-sm" style="width:100%;margin-top:.4rem;justify-content:center;font-size:.74rem;">
                    🤖 اقترح لي الباقي
                </button>
                <div id="ob-wardrobe-result" style="display:none;margin-top:.4rem;"></div>
            </div>
        </div>
    </div>
</div>
`;

// ═══════════════════════════════════════════════════════════════════════
// State
// ═══════════════════════════════════════════════════════════════════════
let _all           = [];
let _outfit        = [];
let _filter        = 'all';
let _gender        = 'men';  // default رجالي — only affects recommendations
let _recommended   = new Set();
let _activeOccasion = null;

// ═══════════════════════════════════════════════════════════════════════
// Init
// ═══════════════════════════════════════════════════════════════════════
(async function init() {
    try {
        _all = await ProductService.getProducts({ per_page: 100 });
    } catch {
        _all = [];
    }
    _renderFilteredGrid();
    _bindGender();
    _bindTabs();
    _bindOccasions();
    _bindCanvasActions();
    _bindSizeAdvisor();
    _bindWardrobe();
})();

// ═══════════════════════════════════════════════════════════════════════
// Gender — only changes recommendation logic, NOT product visibility
// ═══════════════════════════════════════════════════════════════════════
function _bindGender() {
    document.querySelectorAll('.ob-gender-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            _gender = btn.dataset.gender;
            document.querySelectorAll('.ob-gender-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Re-compute recommendations with new gender
            if (_outfit.length > 0) {
                _computeRecommendations();
                _renderFilteredGrid();
            }

            // If occasion is active, re-run it with new gender
            if (_activeOccasion) {
                _applyOccasion(_activeOccasion);
            }
        });
    });
}

// ═══════════════════════════════════════════════════════════════════════
// Helper: get gender-filtered pool (for recommendations only)
// ═══════════════════════════════════════════════════════════════════════
function _getGenderPool() {
    const tag = GENDER_TAG[_gender];
    return _all.filter(p => (p.tags ?? []).some(t => t === tag || t.toLowerCase() === tag));
}

// ═══════════════════════════════════════════════════════════════════════
// Grid rendering — ALWAYS shows ALL products
// ═══════════════════════════════════════════════════════════════════════
function _renderGrid(products) {
    const grid = document.getElementById('ob-grid');
    if (!grid) return;

    if (!products.length) {
        grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;padding:2rem;color:var(--clr-text-muted);">
            لا توجد منتجات في هذه الفئة.</p>`;
        return;
    }

    grid.innerHTML = products.map(p => {
        const selected    = _outfit.some(x => x.id === p.id);
        const recommended = _recommended.has(p.id) && !selected;
        return `
        <div class="ob-item${selected ? ' ob-selected' : ''}${recommended ? ' ob-recommended' : ''}" data-id="${p.id}">
            <div class="ob-item-img">
                <img class="lazy" src="/assets/images/placeholder.svg" data-src="${p.image}" alt="${p.name}"
                     onerror="this.src='https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400&auto=format&fit=crop'">
            </div>
            <div class="ob-item-info">
                <p class="ob-item-name">${p.name}</p>
                <p class="ob-item-price">${p.salePrice ?? p.price} ج.م</p>
                <p class="ob-item-status" style="color:${selected ? '#22c55e' : recommended ? '#f59e0b' : 'var(--clr-text-muted)'};">
                    ${selected ? '✅ مختار' : recommended ? '⭐ مقترح' : '+ اختر'}
                </p>
            </div>
        </div>`;
    }).join('');

    initLazyImages(grid);

    grid.querySelectorAll('.ob-item').forEach(card => {
        card.addEventListener('click', () => {
            const id = parseInt(card.dataset.id);
            const product = _all.find(p => p.id === id);
            if (!product) return;

            const idx = _outfit.findIndex(x => x.id === id);
            if (idx >= 0) _outfit.splice(idx, 1);
            else _outfit.push(product);

            _computeRecommendations();
            _renderFilteredGrid();
            _updateCanvas();
        });
    });
}

function _renderFilteredGrid() {
    let filtered = _all;
    if (_filter !== 'all') {
        filtered = _all.filter(p => p.categories.some(c => c.name === _filter));
    }
    _renderGrid(filtered);
}

// ═══════════════════════════════════════════════════════════════════════
// Smart Recommendations — gender-aware
// ═══════════════════════════════════════════════════════════════════════
function _computeRecommendations() {
    _recommended.clear();
    const toast = document.getElementById('ob-rec-toast');

    if (_outfit.length === 0) {
        if (toast) toast.style.display = 'none';
        return;
    }

    const outfitCats = new Set();
    const outfitIds  = new Set(_outfit.map(p => p.id));
    _outfit.forEach(p => p.categories.forEach(c => outfitCats.add(c.name)));

    // Find complementary categories
    const suggestedCats = new Set();
    outfitCats.forEach(cat => {
        (COMPLEMENT_MAP[cat] ?? []).forEach(c => {
            if (!outfitCats.has(c)) suggestedCats.add(c);
        });
    });

    // Recommend from GENDER POOL only
    const pool = _getGenderPool();
    pool.forEach(p => {
        if (outfitIds.has(p.id)) return;
        if (p.categories.some(c => suggestedCats.has(c.name))) {
            _recommended.add(p.id);
        }
    });

    // Toast
    if (toast && suggestedCats.size > 0) {
        const lastAdded = _outfit[_outfit.length - 1];
        const catNames = [...suggestedCats].slice(0, 3).join(' أو ');
        const gLabel = _gender === 'men' ? 'رجالي' : 'حريمي';
        toast.innerHTML = `<span class="ob-rec-toast">💡 اخترت <strong>${lastAdded.name}</strong> — نقترح ${catNames} ${gLabel} لتكملة إطلالتك</span>`;
        toast.style.display = '';
    } else if (toast) {
        toast.style.display = 'none';
    }
}

// ═══════════════════════════════════════════════════════════════════════
// Category tabs
// ═══════════════════════════════════════════════════════════════════════
function _bindTabs() {
    document.querySelectorAll('.ob-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.ob-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            _filter = btn.dataset.cat;
            _renderFilteredGrid();
        });
    });
}

// ═══════════════════════════════════════════════════════════════════════
// Occasions — gender-aware auto-pick
// ═══════════════════════════════════════════════════════════════════════
function _applyOccasion(occ) {
    _outfit = [];
    _recommended.clear();

    // Search in gender pool only for auto-picks
    const pool = _getGenderPool();
    const scored = pool.map(p => {
        const tagMatches = (p.tags ?? []).filter(t => occ.tags.includes(t)).length;
        return { product: p, score: tagMatches };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

    // Pick one per category (up to 4)
    const pickedCats = new Set();
    for (const { product } of scored) {
        const cat = product.categories[0]?.name;
        if (cat && !pickedCats.has(cat) && _outfit.length < 4) {
            _outfit.push(product);
            pickedCats.add(cat);
        }
    }

    // Recommend remaining
    scored.forEach(({ product }) => {
        if (!_outfit.some(o => o.id === product.id)) {
            _recommended.add(product.id);
        }
    });

    const gLabel = _gender === 'men' ? 'رجالي' : 'حريمي';
    const toast = document.getElementById('ob-rec-toast');
    if (toast) {
        toast.innerHTML = `<span class="ob-rec-toast">🎯 تم اقتراح طقم <strong>${occ.label}</strong> ${gLabel} — يمكنك تعديل الاختيارات!</span>`;
        toast.style.display = '';
    }

    _renderFilteredGrid();
    _updateCanvas();
}

function _bindOccasions() {
    document.querySelectorAll('.ob-occ-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const occ = OCCASIONS.find(o => o.key === btn.dataset.occ);
            if (!occ) return;

            const isActive = btn.classList.contains('active');
            document.querySelectorAll('.ob-occ-btn').forEach(b => b.classList.remove('active'));

            if (isActive) {
                _activeOccasion = null;
                _recommended.clear();
                _renderFilteredGrid();
                const toast = document.getElementById('ob-rec-toast');
                if (toast) toast.style.display = 'none';
                return;
            }

            btn.classList.add('active');
            _activeOccasion = occ;
            _applyOccasion(occ);
        });
    });
}

// ═══════════════════════════════════════════════════════════════════════
// Canvas
// ═══════════════════════════════════════════════════════════════════════
function _updateCanvas() {
    const canvas    = document.getElementById('ob-canvas');
    const emptyMsg  = document.getElementById('ob-empty-msg');
    const countEl   = document.getElementById('ob-count');
    const totalWrap = document.getElementById('ob-total-wrap');
    const totalEl   = document.getElementById('ob-total');
    const addAll    = document.getElementById('ob-add-all');
    const clearBtn  = document.getElementById('ob-clear');
    if (!canvas) return;

    // Clear ALL canvas items
    canvas.querySelectorAll('.ob-canvas-item').forEach(el => el.remove());

    countEl.textContent = `${_outfit.length} قطعة`;

    if (!_outfit.length) {
        if (emptyMsg) emptyMsg.style.display = '';
        if (totalWrap) totalWrap.style.display = 'none';
        if (addAll)   addAll.style.display    = 'none';
        if (clearBtn) clearBtn.style.display  = 'none';
        return;
    }

    if (emptyMsg) emptyMsg.style.display = 'none';
    if (totalWrap) totalWrap.style.display = '';
    if (addAll) addAll.style.display = 'flex';
    if (clearBtn) clearBtn.style.display = '';

    _outfit.forEach((p, i) => {
        const item = document.createElement('div');
        item.className = 'ob-canvas-item';
        item.style.animationDelay = `${i * .04}s`;
        item.innerHTML = `
        <img src="${p.image}" alt="${p.name}" onerror="this.src='/assets/images/placeholder.svg'">
        <div style="flex:1;min-width:0;">
            <p class="ob-canvas-item-name">${p.name}</p>
            <p class="ob-canvas-item-price">${p.salePrice ?? p.price} ج.م</p>
        </div>
        <button class="ob-remove-btn" title="إزالة">✕</button>`;

        item.querySelector('.ob-remove-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            _outfit = _outfit.filter(x => x.id !== p.id);
            _computeRecommendations();
            _updateCanvas();
            _renderFilteredGrid();
        });
        canvas.appendChild(item);
    });

    const total = _outfit.reduce((s, p) => s + parseFloat(p.salePrice ?? p.price), 0);
    if (totalEl) totalEl.textContent = `${total.toLocaleString('ar-EG')} ج.م`;
}

function _bindCanvasActions() {
    document.getElementById('ob-add-all')?.addEventListener('click', async () => {
        const btn = document.getElementById('ob-add-all');
        btn.disabled    = true;
        btn.textContent = 'جارِ الإضافة...';
        try {
            for (const p of _outfit) await CartService.addToCart(p, 1, 'M');
            btn.textContent = '✅ تمت الإضافة!';
            setTimeout(() => { btn.disabled = false; btn.textContent = '🛒 أضف الطقم للسلة'; }, 2000);
        } catch {
            btn.disabled = false; btn.textContent = '🛒 أضف الطقم للسلة';
        }
    });

    document.getElementById('ob-clear')?.addEventListener('click', () => {
        _outfit = [];
        _recommended.clear();
        _activeOccasion = null;
        document.querySelectorAll('.ob-occ-btn').forEach(b => b.classList.remove('active'));
        const toast = document.getElementById('ob-rec-toast');
        if (toast) toast.style.display = 'none';
        _updateCanvas();
        _renderFilteredGrid();
    });
}

// ═══════════════════════════════════════════════════════════════════════
// Size Advisor
// ═══════════════════════════════════════════════════════════════════════
function _bindSizeAdvisor() {
    document.getElementById('ob-size-calc')?.addEventListener('click', () => {
        const h = parseFloat(document.getElementById('ob-height')?.value);
        const w = parseFloat(document.getElementById('ob-weight')?.value);
        const res = document.getElementById('ob-size-result');
        if (!h || !w || !res) return;

        const bmi = w / (h / 100);
        let size = 'M';
        if (bmi < 45 && h < 165) size = 'S';
        else if (bmi >= 55 && bmi < 70 && h >= 160 && h < 180) size = 'M';
        else if (bmi >= 70 && bmi < 85 && h >= 170 && h < 190) size = 'L';
        else if (bmi >= 85 && bmi < 100 && h >= 175) size = 'XL';
        else if (bmi >= 100) size = 'XXL';

        res.textContent = `📐 المقاس الأنسب: ${size}`;
        res.style.display = 'block';
    });
}

// ═══════════════════════════════════════════════════════════════════════
// Wardrobe completion — gender-aware
// ═══════════════════════════════════════════════════════════════════════
function _bindWardrobe() {
    document.getElementById('ob-wardrobe-btn')?.addEventListener('click', () => {
        const input  = document.getElementById('ob-wardrobe');
        const result = document.getElementById('ob-wardrobe-result');
        if (!input || !result) return;

        const text = input.value.trim().toLowerCase();
        if (!text) {
            result.innerHTML = '<p style="color:var(--clr-error);font-size:.76rem;">اكتب القطع اللي عندك أولاً</p>';
            result.style.display = '';
            return;
        }

        const userHas = new Set();
        const keywords = {
            'قميص': 'قمصان', 'شيرت': 'قمصان', 'بلوزة': 'قمصان',
            'تيشيرت': 'تيشيرتات', 'تي شيرت': 'تيشيرتات',
            'بنطلون': 'بناطيل', 'جينز': 'بناطيل', 'شورت': 'بناطيل',
            'فستان': 'فساتين',
            'جاكيت': 'جاكيتات', 'بليزر': 'جاكيتات',
            'حذاء': 'أحذية', 'كعب': 'أحذية', 'صندل': 'أحذية', 'حذا': 'أحذية', 'سنيكر': 'أحذية',
            'شنطة': 'حقائب', 'حقيبة': 'حقائب', 'شنط': 'حقائب',
            'تنورة': 'تنانير', 'بدلة': 'بدلات',
            'ساعة': 'إكسسوارات', 'نظارة': 'إكسسوارات', 'كوفية': 'إكسسوارات',
            'عباية': 'عبايات',
        };

        Object.entries(keywords).forEach(([kw, cat]) => {
            if (text.includes(kw)) userHas.add(cat);
        });

        const needsCats = new Set();
        userHas.forEach(cat => {
            (COMPLEMENT_MAP[cat] ?? []).forEach(c => {
                if (!userHas.has(c)) needsCats.add(c);
            });
        });

        if (needsCats.size === 0) {
            result.innerHTML = '<p style="font-size:.76rem;color:var(--clr-text-muted);">جرّب كتابة أسماء واضحة: بنطلون، قميص، حذاء</p>';
            result.style.display = '';
            return;
        }

        // Gender-aware suggestions
        const pool = _getGenderPool();
        const suggestions = [];
        needsCats.forEach(cat => {
            const candidates = pool.filter(p => p.categories.some(c => c.name === cat));
            if (candidates.length) {
                const best = candidates.sort((a, b) => (b.onSale ? 1 : 0) - (a.onSale ? 1 : 0) || b.id - a.id)[0];
                suggestions.push(best);
            }
        });

        if (!suggestions.length) {
            result.innerHTML = '<p style="font-size:.76rem;color:var(--clr-text-muted);">لا توجد اقتراحات مناسبة حالياً</p>';
            result.style.display = '';
            return;
        }

        result.innerHTML = `
            <p style="font-size:.74rem;font-weight:700;margin:0 0 .4rem;color:var(--clr-accent);">🎯 نقترح:</p>
            ${suggestions.map(p => `
                <div style="display:flex;align-items:center;gap:.4rem;margin-bottom:.35rem;cursor:pointer;padding:.25rem;
                            border-radius:6px;transition:background .15s;"
                     onclick="document.querySelector('.ob-item[data-id=\\'${p.id}\\']')?.click()">
                    <img src="${p.image}" style="width:30px;height:30px;object-fit:cover;border-radius:5px;"
                         onerror="this.src='/assets/images/placeholder.svg'">
                    <div>
                        <p style="font-size:.7rem;font-weight:700;margin:0;">${p.name}</p>
                        <p style="font-size:.66rem;color:var(--clr-accent);font-weight:800;margin:0;">${p.salePrice ?? p.price} ج.م</p>
                    </div>
                </div>
            `).join('')}
        `;
        result.style.display = '';

        suggestions.forEach(p => _recommended.add(p.id));
        _renderFilteredGrid();
    });
}
