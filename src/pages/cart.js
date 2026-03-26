/**
 * cart.js — Page script for cart.html
 * File: src/pages/cart.js
 */
import CartService from '../services/cart.service.js';
import { appStore } from '../core/AppState.js';

const root = document.getElementById('cart-root');

function render() {
    const { items, subtotal, shippingCost, total, amountToFreeShipping } = CartService.getCartSummary();

    if (!items.length) {
        root.innerHTML = `
        <div style="text-align:center;padding:5rem 1rem;">
            <div style="margin-bottom:1.5rem;display:flex;justify-content:center;color:var(--clr-border);">
                <svg width="68" height="68" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
            </div>
            <h2 style="margin-bottom:.5rem;">سلتك فارغة</h2>
            <p style="color:var(--clr-text-muted);margin-bottom:2rem;">اكتشف أحدث صيحات الموضة وأضف ما يعجبك</p>
            <a href="/pages/catalog.html" class="btn btn-primary btn-lg">تسوق الآن</a>
        </div>`;
        return;
    }

    const shipBanner = amountToFreeShipping > 0
            ? `<div style="background:rgba(99,102,241,.08);border:1px solid rgba(99,102,241,.2);border-radius:12px;
                        padding:.8rem 1rem;margin-bottom:1.5rem;font-size:.85rem;color:var(--clr-text-main);display:flex;align-items:center;gap:.5rem;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--clr-accent)"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg> أضف <strong><span style="color:var(--clr-accent);font-size:1rem;font-family:var(--font-en);">${amountToFreeShipping.toFixed(0)} ج.م</span></strong> للحصول على شحن <span style="color:#22c55e;font-weight:900;font-size:1.1rem;">مجاناً</span>
            </div>`
            : `<div style="background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.2);border-radius:12px;
                        padding:.9rem 1rem;margin-bottom:1.5rem;font-size:.85rem;color:var(--clr-text-main);display:flex;align-items:center;gap:.5rem;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:#22c55e;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> تهانينا! لقد حصلت كلياً على شحن <span style="color:#22c55e;font-weight:900;font-size:1.1rem;">مجاني</span>
            </div>`;

    root.innerHTML = `
    ${shipBanner}

    <!-- Items -->
    <div style="display:flex;flex-direction:column;gap:1rem;margin-bottom:2rem;">
        ${items.map((item, i) => `
        <div class="product-card" style="flex-direction:row;padding:1rem;gap:1rem;align-items:center;border-radius:16px;transform:none;cursor:default;">
            <img src="${item.image}" alt="${item.name}"
                 onerror="this.src='/assets/images/placeholder.svg'"
                 style="width:80px;height:100px;object-fit:cover;border-radius:12px;flex-shrink:0;">
            <div style="flex:1;min-width:0;">
                <a href="/pages/product.html?id=${item.product_id}"
                   style="font-weight:700;font-size:.92rem;display:block;margin-bottom:.2rem;">${item.name}</a>
                <p style="margin:0 0 .6rem;font-size:.8rem;color:var(--clr-text-muted);">المقاس: ${item.size ?? 'M'}</p>
                <div style="display:flex;align-items:center;gap:.5rem;">
                    <button class="qty-btn icon-btn" data-action="dec" data-index="${i}"
                            style="width:30px;height:30px;border-radius:50%;border:1.5px solid var(--clr-border);">−</button>
                    <span style="font-weight:700;min-width:28px;text-align:center;font-family:var(--font-en);">${item.quantity}</span>
                    <button class="qty-btn icon-btn" data-action="inc" data-index="${i}"
                            style="width:30px;height:30px;border-radius:50%;border:1.5px solid var(--clr-border);">+</button>
                </div>
            </div>
            <div style="text-align:left;flex-shrink:0;">
                <p style="font-weight:800;font-size:1.05rem;margin:0 0 .5rem;color:var(--clr-accent);">
                    ${(item.price * item.quantity).toFixed(2)} ج.م</p>
                <button class="remove-btn" data-index="${i}"
                        style="font-size:.75rem;color:var(--clr-error);background:none;border:none;
                               cursor:pointer;font-family:inherit;font-weight:600;">حذف ✕</button>
            </div>
        </div>`).join('')}
    </div>

    <!-- Summary -->
    <div class="product-card" style="flex-direction:column;padding:1.5rem;border-radius:16px;gap:0;transform:none;cursor:default;">
        <h3 style="margin:0 0 1.25rem;">ملخص الطلب</h3>
        <div style="display:flex;justify-content:space-between;margin-bottom:.6rem;font-size:.9rem;">
            <span>المجموع الفرعي</span><span>${subtotal.toFixed(2)} ج.م</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:1.25rem;font-size:.9rem;">
            <span>الشحن</span>
            <span style="color:${shippingCost===0?'#22c55e':'inherit'}">${shippingCost===0?'مجاني':shippingCost+' ج.م'}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:1.25rem;
                    border-top:1px solid var(--clr-border);padding-top:1rem;">
            <span>الإجمالي</span>
            <span style="color:var(--clr-accent);">${total.toFixed(2)} ج.م</span>
        </div>
        <a href="/pages/checkout.html" class="btn btn-primary btn-lg"
           style="margin-top:1.5rem;width:100%;justify-content:center;">
            إتمام الشراء →
        </a>
        <a href="/pages/catalog.html"
           style="display:block;text-align:center;margin-top:.75rem;font-size:.85rem;color:var(--clr-text-muted);">
            مواصلة التسوق
        </a>
    </div>`;

    _bind();
}

function _bind() {
    root.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const i   = parseInt(btn.dataset.index);
            const inc = btn.dataset.action === 'inc';
            const cur = appStore.state.cart[i]?.quantity ?? 1;
            
            if (!inc && cur <= 1) {
                CartService.removeFromCart(i);
            } else {
                CartService.updateQuantity(i, inc ? cur + 1 : cur - 1);
            }
        });
    });
    root.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', () => CartService.removeFromCart(parseInt(btn.dataset.index)));
    });
}

// Initial render
render();

// Re-render on state change
appStore.subscribe('cart', render);
