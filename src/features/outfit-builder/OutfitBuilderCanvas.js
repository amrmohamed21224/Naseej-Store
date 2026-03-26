/**
 * Outfit Builder Canvas — Interactive Visual Builder
 * File: src/features/outfit-builder/OutfitBuilderCanvas.js
 *
 * Features:
 *  - Drag-and-drop mannequin "slots" (top, bottom, shoes, accessory)
 *  - Product thumbnail drop zones with accept/reject animation
 *  - Save outfit to global state
 *  - Animated outfit reveal
 *  - Fully mouse AND touch friendly
 */

import { appStore }    from '../../core/AppState.js';
import CartService     from '../../services/cart.service.js';

const SLOTS = [
    { id: 'top',       label: 'الجزء العلوي',       emoji: '👕', accept: ['قمصان','تيشيرتات','بلوزات','جاكيتات','فساتين','توبات'] },
    { id: 'bottom',    label: 'الجزء السفلي',       emoji: '👖', accept: ['بناطيل','جينز','تنانير','بناطيل رياضية'] },
    { id: 'shoes',     label: 'الأحذية',             emoji: '👟', accept: ['أحذية','أحذية رياضية','أحذية كعب'] },
    { id: 'accessory', label: 'الإكسسوار',          emoji: '👜', accept: ['إكسسوارات','حقائب','شنط','ساعات'] },
];

const CSS = `
.obc-root {
    font-family: var(--font-ar, 'Cairo', sans-serif);
    display: flex;
    flex-direction: column;
    gap: 2rem;
}

/* ── Canvas ─────────────────────────────────────────── */
.obc-canvas {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
    align-items: start;
}
@media(min-width:640px) {
    .obc-canvas { grid-template-columns: repeat(4, 1fr); }
}

.obc-slot {
    background: var(--clr-surface, #fff);
    border: 2px dashed var(--clr-border, #e5e5e5);
    border-radius: 16px;
    padding: .75rem;
    min-height: 200px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: .5rem;
    text-align: center;
    cursor: default;
    position: relative;
    transition: border-color .2s ease, background .2s ease, transform .25s cubic-bezier(.34,1.56,.64,1);
}
.obc-slot.drag-over {
    border-color: #6366f1;
    background: rgba(99,102,241,.06);
    transform: scale(1.03);
}
.obc-slot.filled {
    border-style: solid;
    border-color: rgba(99,102,241,.3);
}
.obc-slot.reject-anim { animation: slot-reject .3s ease; }
@keyframes slot-reject {
    0%,100%{ transform: translateX(0); }
    25%    { transform: translateX(-6px); }
    75%    { transform: translateX(6px); }
}

.obc-slot-icon { font-size: 2.5rem; }
.obc-slot-label { font-size: .75rem; font-weight: 700; color: var(--clr-text-muted,#a1a1aa); text-transform: uppercase; letter-spacing: .06em; }

.obc-slot-product {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .4rem;
    animation: slot-populate .35s cubic-bezier(.34,1.56,.64,1);
}
@keyframes slot-populate {
    from { transform: scale(.7); opacity: 0; }
    to   { transform: scale(1);  opacity: 1; }
}
.obc-slot-img {
    width: 100%;
    aspect-ratio: 3/4;
    object-fit: cover;
    border-radius: 10px;
}
.obc-slot-name {
    font-size: .7rem;
    font-weight: 600;
    text-align: center;
    color: var(--clr-text-main,#171717);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    width: 100%;
}
.obc-slot-price { font-size: .73rem; font-weight: 800; font-family: 'Outfit', sans-serif; color: #6366f1; }
.obc-clear-btn {
    position: absolute;
    top: 6px;
    inset-inline-end: 6px;
    width: 22px; height: 22px;
    border-radius: 50%;
    background: rgba(239,68,68,.85);
    color: #fff;
    border: none;
    font-size: .8rem;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: transform .2s cubic-bezier(.34,1.56,.64,1);
}
.obc-clear-btn:hover { transform: scale(1.15); }

/* ── Actions Bar ─────────────────────────────────────── */
.obc-actions {
    display: flex;
    gap: .75rem;
    flex-wrap: wrap;
    justify-content: center;
}

/* ── Summary ─────────────────────────────────────────── */
.obc-summary {
    background: linear-gradient(135deg, rgba(99,102,241,.08), rgba(139,92,246,.08));
    border: 1px solid rgba(99,102,241,.2);
    border-radius: 14px;
    padding: 1rem 1.25rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: .5rem;
}
.obc-total-label { font-size: .82rem; color: var(--clr-text-muted,#a1a1aa); }
.obc-total-price { font-size: 1.3rem; font-weight: 900; font-family: 'Outfit', sans-serif; color: #6366f1; }

/* ── Draggable product chip in the palette ───────────── */
.obc-palette {
    display: flex;
    gap: .6rem;
    flex-wrap: wrap;
}
.obc-product-chip {
    display: flex;
    align-items: center;
    gap: .5rem;
    background: var(--clr-surface, #fff);
    border: 1px solid var(--clr-border, #e5e5e5);
    border-radius: 10px;
    padding: .4rem .6rem;
    cursor: grab;
    font-size: .72rem;
    font-weight: 600;
    transition: box-shadow .2s ease, transform .2s ease;
    user-select: none;
}
.obc-product-chip:hover { box-shadow: 0 4px 12px rgba(0,0,0,.12); transform: translateY(-2px); }
.obc-product-chip:active { cursor: grabbing; transform: scale(.96); }
.obc-chip-img { width: 32px; height: 40px; object-fit: cover; border-radius: 6px; flex-shrink: 0; }
`;

export default class OutfitBuilderCanvas {
    /**
     * @param {Element} container  - Where to mount the canvas
     * @param {Array}   products   - Product pool to drag from (formatted by ProductService)
     */
    constructor(container, products = []) {
        this.container = container;
        this.products  = products;
        this.slots     = {};  // slotId → product | null
        SLOTS.forEach(s => { this.slots[s.id] = null; });
        this._root = null;
    }

    mount() {
        // Inject CSS once
        if (!document.getElementById('obc-css')) {
            const s = document.createElement('style');
            s.id = 'obc-css';
            s.textContent = CSS;
            document.head.appendChild(s);
        }

        this._root = document.createElement('div');
        this._root.className = 'obc-root';

        this._root.appendChild(this._buildCanvas());
        this._root.appendChild(this._buildSummary());
        this._root.appendChild(this._buildActions());
        this._root.appendChild(this._buildPalette());

        this.container.appendChild(this._root);
    }

    // ─────────────────────────────────────────────────────────────────
    _buildCanvas() {
        const grid = document.createElement('div');
        grid.className = 'obc-canvas';

        SLOTS.forEach(slotDef => {
            const slotEl = this._buildSlot(slotDef);
            grid.appendChild(slotEl);
        });

        return grid;
    }

    _buildSlot(slotDef) {
        const el = document.createElement('div');
        el.className          = 'obc-slot';
        el.id                 = `slot-${slotDef.id}`;
        el.dataset.slot       = slotDef.id;
        el.innerHTML = `
            <div class="obc-slot-icon">${slotDef.emoji}</div>
            <div class="obc-slot-label">${slotDef.label}</div>
        `;

        // ── Drag-and-drop ────────────────────────────────────────────
        el.addEventListener('dragover', (e) => {
            e.preventDefault();
            el.classList.add('drag-over');
        });
        el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
        el.addEventListener('drop', (e) => {
            e.preventDefault();
            el.classList.remove('drag-over');
            const productId = e.dataTransfer?.getData('text/plain');
            if (!productId) return;
            const product = this.products.find(p => String(p.id) === productId);
            if (!product) return;
            this._dropProduct(slotDef, el, product);
        });

        // ── Touch support ────────────────────────────────────────────
        el.addEventListener('touchend', (e) => {
            const touch = e.changedTouches[0];
            const product = this._activeTouchProduct;
            if (!product) return;
            const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('.obc-slot');
            if (!target || target !== el) return;
            const sDef = SLOTS.find(s => s.id === el.dataset.slot);
            if (sDef) this._dropProduct(sDef, el, product);
        });

        return el;
    }

    _dropProduct(slotDef, slotEl, product) {
        // Check category acceptance
        const productCats = product.categories.map(c => c.name);
        const accepted    = slotDef.accept.some(ac => productCats.includes(ac));

        if (!accepted) {
            slotEl.classList.add('reject-anim');
            setTimeout(() => slotEl.classList.remove('reject-anim'), 400);
            return;
        }

        this.slots[slotDef.id] = product;
        this._renderSlotProduct(slotEl, slotDef, product);
        this._refreshSummary();
    }

    _renderSlotProduct(slotEl, slotDef, product) {
        slotEl.innerHTML = '';
        slotEl.classList.add('filled');

        // Clear button
        const clearBtn = document.createElement('button');
        clearBtn.className   = 'obc-clear-btn';
        clearBtn.textContent = '×';
        clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.slots[slotDef.id] = null;
            slotEl.classList.remove('filled');
            slotEl.innerHTML = `
                <div class="obc-slot-icon">${slotDef.emoji}</div>
                <div class="obc-slot-label">${slotDef.label}</div>
            `;
            this._refreshSummary();
        });
        slotEl.appendChild(clearBtn);

        // Product info
        const info = document.createElement('div');
        info.className = 'obc-slot-product';
        info.innerHTML = `
            <img class="obc-slot-img" src="${product.image}" alt="${product.name}" loading="lazy">
            <p class="obc-slot-name">${product.name}</p>
            <p class="obc-slot-price">${product.price} ج.م</p>
        `;
        slotEl.appendChild(info);
    }

    _buildSummary() {
        const summary = document.createElement('div');
        summary.id        = 'obc-summary';
        summary.className = 'obc-summary';
        summary.style.display = 'none';
        return summary;
    }

    _refreshSummary() {
        const summary    = this._root.querySelector('#obc-summary');
        const filled     = Object.values(this.slots).filter(Boolean);
        if (filled.length === 0) { summary.style.display = 'none'; return; }

        const total      = filled.reduce((s, p) => s + p.price, 0).toFixed(2);
        summary.style.display = 'flex';
        summary.innerHTML = `
            <div>
                <div class="obc-total-label">سعر الطقم الكامل</div>
                <div class="obc-total-price">${total} ج.م</div>
            </div>
            <span style="font-size:.78rem; color:var(--clr-text-muted);">${filled.length} من 4 قطع</span>
        `;
    }

    _buildActions() {
        const bar = document.createElement('div');
        bar.className = 'obc-actions';

        const saveBtn = document.createElement('button');
        saveBtn.className   = 'btn btn-primary';
        saveBtn.textContent = '💾 احفظ الطقم';
        saveBtn.addEventListener('click', () => {
            const filled = Object.entries(this.slots)
                .filter(([, p]) => p)
                .map(([slot, p]) => ({ slot, product: p }));

            if (filled.length === 0) return;

            const outfit = {
                id:    `outfit_builder_${Date.now()}`,
                items: filled,
                total: filled.reduce((s, { product: p }) => s + p.price, 0),
            };
            appStore.dispatch('SAVE_OUTFIT', outfit);
            saveBtn.textContent = '✅ تم الحفظ!';
            setTimeout(() => { saveBtn.textContent = '💾 احفظ الطقم'; }, 2000);
        });

        const addAllBtn = document.createElement('button');
        addAllBtn.className   = 'btn btn-outline';
        addAllBtn.textContent = '🛒 أضف الكل للسلة';
        addAllBtn.addEventListener('click', () => {
            Object.values(this.slots).filter(Boolean).forEach(p => {
                try { CartService.addToCart(p, 1, 'M'); } catch { /* out of stock */ }
            });
            addAllBtn.textContent = '✅ تمت الإضافة!';
            setTimeout(() => { addAllBtn.textContent = '🛒 أضف الكل للسلة'; }, 2000);
        });

        bar.appendChild(saveBtn);
        bar.appendChild(addAllBtn);
        return bar;
    }

    _buildPalette() {
        if (!this.products.length) return document.createDocumentFragment();

        const wrap = document.createElement('div');
        wrap.innerHTML = '<p style="font-size:.8rem;font-weight:700;margin-bottom:.5rem;color:var(--clr-text-muted);">اسحب منتجاً على الخانة المناسبة</p>';

        const palette = document.createElement('div');
        palette.className = 'obc-palette';

        this.products.slice(0, 16).forEach(product => {
            const chip = document.createElement('div');
            chip.className = 'obc-product-chip';
            chip.draggable = true;
            chip.innerHTML = `
                <img class="obc-chip-img" src="${product.image}" alt="${product.name}" loading="lazy">
                <span>${product.name.substring(0, 18)}${product.name.length > 18 ? '…' : ''}</span>
            `;

            // ── Mouse drag ───────────────────────────────────────────
            chip.addEventListener('dragstart', (e) => {
                e.dataTransfer?.setData('text/plain', String(product.id));
                chip.style.opacity = '.5';
            });
            chip.addEventListener('dragend', () => { chip.style.opacity = ''; });

            // ── Touch drag ───────────────────────────────────────────
            chip.addEventListener('touchstart', () => { this._activeTouchProduct = product; }, { passive: true });
            chip.addEventListener('touchend',   () => { this._activeTouchProduct = null; });

            palette.appendChild(chip);
        });

        wrap.appendChild(palette);
        return wrap;
    }
}
