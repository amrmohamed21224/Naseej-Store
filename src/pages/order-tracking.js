/**
 * order-tracking.js — Page script for order-tracking.html
 * File: src/pages/order-tracking.js
 */

const root = document.getElementById('tracking-root');

root.innerHTML = `
<div style="text-align:center;margin-bottom:2.5rem;">
    <div style="font-size:4rem;margin-bottom:1rem;">📦</div>
    <h1 style="margin-bottom:.5rem;">تتبع طلبك</h1>
    <p style="color:var(--clr-text-muted);">أدخل رقم الطلب لمعرفة حالته الحالية</p>
</div>

<!-- Search form -->
<div class="product-card" style="border-radius:16px;padding:1.5rem;flex-direction:column;gap:0;margin-bottom:1.5rem;transform:none;cursor:default;">
    <label style="font-size:.85rem;font-weight:600;display:block;margin-bottom:.5rem;">رقم الطلب</label>
    <div style="display:flex;gap:.75rem;">
        <input type="text" id="order-id-input" placeholder="مثال: 12345"
               autocomplete="off" dir="ltr"
               style="flex:1;">
        <button id="track-btn" class="btn btn-primary" style="min-width:100px;flex-shrink:0;">
            تتبع
        </button>
    </div>
</div>

<!-- Result -->
<div id="tracking-result"></div>

<!-- Recent orders demo -->
<div class="product-card" style="border-radius:16px;padding:1.25rem;flex-direction:column;gap:0;margin-top:1.5rem;transform:none;cursor:default;">
    <h3 style="margin:0 0 1rem;font-size:.95rem;color:var(--clr-text-muted);">طلبات أخيرة (تجريبي)</h3>
    ${[
        { id:'ORD-2025-001', status:'تم التسليم ✅', date:'5 مارس 2025', amount:'780 ج.م' },
        { id:'ORD-2025-002', status:'في الطريق 🚚',  date:'10 مارس 2025', amount:'450 ج.م' },
    ].map(o => `
    <div class="demo-order" data-id="${o.id}"
         style="display:flex;justify-content:space-between;align-items:center;
                padding:.75rem;border-radius:10px;cursor:pointer;transition:background .15s ease;margin-bottom:.5rem;">
        <div>
            <p style="font-weight:700;margin:0;font-size:.88rem;font-family:var(--font-en);">${o.id}</p>
            <p style="margin:0;font-size:.78rem;color:var(--clr-text-muted);">${o.date}</p>
        </div>
        <div style="text-align:left;">
            <p style="margin:0;font-size:.85rem;font-weight:700;">${o.amount}</p>
            <p style="margin:0;font-size:.78rem;">${o.status}</p>
        </div>
    </div>`).join('')}
</div>`;

// Track button
document.getElementById('track-btn')?.addEventListener('click', _track);
document.getElementById('order-id-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') _track();
});

// Demo order click
document.querySelectorAll('.demo-order').forEach(el => {
    el.style.transition = 'background .15s ease';
    el.addEventListener('mouseenter', () => { el.style.background = 'var(--clr-surface-2)'; });
    el.addEventListener('mouseleave', () => { el.style.background = ''; });
    el.addEventListener('click', () => {
        const input = document.getElementById('order-id-input');
        if (input) { input.value = el.dataset.id; _track(); }
    });
});

function _track() {
    const input  = document.getElementById('order-id-input');
    const result = document.getElementById('tracking-result');
    const id     = input?.value?.trim();

    if (!id) {
        input?.focus();
        return;
    }

    result.innerHTML = `<div style="height:120px;" class="skeleton"></div>`;

    // Simulate API call
    setTimeout(() => {
        let order = null;
        try {
            const saved = JSON.parse(localStorage.getItem('app_my_orders')) || {};
            if (saved[id]) order = saved[id];
        } catch(e) {}

        if (order) {
            // Actual user order found
            result.innerHTML = `
            <div class="product-card" style="border-radius:16px;padding:1.5rem;flex-direction:column;gap:0;transform:none;cursor:default;animation:fade-up .4s ease both;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;">
                    <h3 style="margin:0;font-size:1.1rem;">طلب رقم <span style="font-family:var(--font-en);color:var(--clr-accent);font-weight:900;">${id}</span></h3>
                    <span style="font-size:.8rem;color:var(--clr-text-muted);background:var(--clr-surface-2);padding:.2rem .6rem;border-radius:6px;">${order.date}</span>
                </div>
                
                <!-- Customer Details Card -->
                <div style="background:color-mix(in srgb, var(--clr-surface-2) 60%, transparent); border:1px solid var(--clr-border); border-radius:12px; padding:1.25rem; margin-bottom:2rem; font-size:.88rem; line-height:1.7;">
                    <h4 style="margin:0 0 1rem;font-size:.95rem;color:var(--clr-accent);"><span style="font-size:1.2rem;vertical-align:middle;">📋</span> بيانات الطلب</h4>
                    <p style="margin:0 0 .5rem;">👤 <strong style="color:var(--clr-text-main);">اسم المتلقي:</strong> <span style="color:var(--clr-accent);font-weight:700;">${order.customer.name}</span></p>
                    <p style="margin:0 0 .5rem;">📞 <strong style="color:var(--clr-text-main);">رقم الهاتف:</strong> <span dir="ltr" style="font-family:var(--font-en);font-weight:600;">${order.customer.phone}</span></p>
                    <p style="margin:0 0 .5rem;">📍 <strong style="color:var(--clr-text-main);">عنوان التوصيل:</strong> ${order.customer.city} - ${order.customer.address}</p>
                    <p style="margin:0;padding-top:.5rem;border-top:1px dashed var(--clr-border);">💵 <strong style="color:var(--clr-text-main);">المبلغ الإجمالي:</strong> <span style="color:#22c55e;font-weight:900;font-size:1.05rem;">${order.amount}</span></p>
                </div>

                <h4 style="margin:0 0 1.25rem;font-size:1rem;">حالة الطلب:</h4>
                <div style="display:flex;flex-direction:column;gap:0;">
                    ${order.steps.map((s, i) => `
                    <div style="display:flex;gap:1rem;align-items:flex-start;">
                        <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0;">
                            <div style="width:40px;height:40px;border-radius:50%;
                                        background:${s.done ? 'var(--clr-accent)' : 'var(--clr-surface-2)'};
                                        border:2px solid ${s.done ? 'var(--clr-accent)' : 'var(--clr-border)'};
                                        display:flex;align-items:center;justify-content:center;font-size:1.1rem;
                                        color:${s.done ? '#fff' : 'inherit'};
                                        box-shadow:${s.done ? '0 0 12px var(--accent-glow)' : 'none'};">
                                ${s.done ? s.icon : '<span style="opacity:.3">'+s.icon+'</span>'}
                            </div>
                            ${i < order.steps.length - 1
                                ? `<div style="width:3px;height:32px;background:${s.done ? 'var(--clr-accent)' : 'var(--clr-border)'};margin-block:.2rem;border-radius:2px;"></div>`
                                : ''}
                        </div>
                        <div style="padding-top:.5rem;padding-bottom:${i < order.steps.length-1 ? '.5rem' : '0'};">
                            <p style="margin:0 0 .2rem;font-weight:${s.done ? '800' : '600'};font-size:.95rem;
                                      color:${s.done ? 'var(--clr-accent)' : 'var(--clr-text-muted)'};">
                                ${s.label}</p>
                            <p style="margin:0;font-size:.75rem;color:var(--clr-text-muted);">${s.date}</p>
                        </div>
                    </div>`).join('')}
                </div>
            </div>`;
        } else {
            // Fallback (Not found or demo order)
            const steps = [
                { icon:'✅', label:'تم استلام الطلب',        done: true,  date: '10 مارس 2025 — 09:32 ص' },
                { icon:'📦', label:'قيد التحضير',             done: true,  date: '10 مارس 2025 — 02:15 م' },
                { icon:'🚚', label:'تم التسليم لشركة الشحن', done: true,  date: '11 مارس 2025 — 10:00 ص' },
                { icon:'📍', label:'في الطريق إليك',          done: id.includes('001') ? false : true, date: 'قريباً' },
                { icon:'🏠', label:'تم التسليم',              done: id.includes('001'), date: id.includes('001') ? '12 مارس 2025 — 03:44 م' : '—' },
            ];

            const isDemo = id.includes('001') || id.includes('002');
            if (!isDemo) {
                result.innerHTML = `
                <div style="text-align:center;padding:2rem;background:var(--clr-surface-2);border-radius:16px;">
                    <div style="font-size:3rem;margin-bottom:1rem;">🔍</div>
                    <h3 style="color:var(--clr-error);margin-bottom:.5rem;">لم يتم العثور على الطلب</h3>
                    <p style="color:var(--clr-text-muted);font-size:.9rem;">تأكد من رقم الطلب وحاول مرة أخرى. أرقام الطلبات تبدأ بـ NSJ-</p>
                </div>`;
                return;
            }

            result.innerHTML = `
            <div class="product-card" style="border-radius:16px;padding:1.5rem;flex-direction:column;gap:0;transform:none;cursor:default;animation:fade-up .4s ease both;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;">
                    <h3 style="margin:0;font-size:1.1rem;">طلب رقم <span style="font-family:var(--font-en);color:var(--clr-accent);font-weight:900;">${id}</span></h3>
                    <span style="font-size:.8rem;color:var(--clr-text-muted);background:var(--clr-surface-2);padding:.2rem .6rem;border-radius:6px;">تقدير الوصول: 3–5 أيام</span>
                </div>
                
                <h4 style="margin:0 0 1.25rem;font-size:1rem;">حالة الطلب:</h4>
                <div style="display:flex;flex-direction:column;gap:0;">
                    ${steps.map((s, i) => `
                    <div style="display:flex;gap:1rem;align-items:flex-start;">
                        <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0;">
                            <div style="width:40px;height:40px;border-radius:50%;
                                        background:${s.done ? 'var(--clr-accent)' : 'var(--clr-surface-2)'};
                                        border:2px solid ${s.done ? 'var(--clr-accent)' : 'var(--clr-border)'};
                                        display:flex;align-items:center;justify-content:center;font-size:1.1rem;
                                        color:${s.done ? '#fff' : 'inherit'};
                                        box-shadow:${s.done ? '0 0 12px var(--accent-glow)' : 'none'};">
                                ${s.done ? s.icon : '<span style="opacity:.3">'+s.icon+'</span>'}
                            </div>
                            ${i < steps.length - 1
                                ? `<div style="width:3px;height:32px;background:${s.done ? 'var(--clr-accent)' : 'var(--clr-border)'};margin-block:.2rem;border-radius:2px;"></div>`
                                : ''}
                        </div>
                        <div style="padding-top:.5rem;padding-bottom:${i < steps.length-1 ? '.5rem' : '0'};">
                            <p style="margin:0 0 .2rem;font-weight:${s.done ? '800' : '600'};font-size:.95rem;
                                      color:${s.done ? 'var(--clr-accent)' : 'var(--clr-text-muted)'};">
                                ${s.label}</p>
                            <p style="margin:0;font-size:.75rem;color:var(--clr-text-muted);">${s.date}</p>
                        </div>
                    </div>`).join('')}
                </div>
            </div>`;
        }
    }, 900);
}
