/**
 * checkout.js — Page script for checkout.html
 * File: src/pages/checkout.js
 */
import CartService from '../services/cart.service.js';
import OrderService from '../services/order.service.js';
import LoyaltyService from '../services/loyalty.service.js';

const root = document.getElementById('checkout-root');

function render() {
    const { items, subtotal, shippingCost, total } = CartService.getCartSummary();

    if (!items.length) {
        // Did we just submit an order and refresh? Show success screen.
        try {
            const lastSuccessDetails = sessionStorage.getItem('last_order_successHTML');
            if (lastSuccessDetails) {
                root.innerHTML = lastSuccessDetails;
                return;
            }
        } catch(e) {}

        root.innerHTML = `
        <div style="text-align:center;padding:5rem 1rem;">
            <div style="font-size:4rem;margin-bottom:1rem;">🛒</div>
            <h2 style="margin-bottom:.5rem;">سلتك فارغة</h2>
            <p style="color:var(--clr-text-muted);margin-bottom:2rem;">أضف منتجات أولاً قبل إتمام الشراء</p>
            <a href="/pages/catalog.html" class="btn btn-primary btn-lg">تسوق الآن</a>
        </div>`;
        return;
    }

    root.innerHTML = `
    <!-- Order summary -->
    <div class="product-card" style="flex-direction:column;gap:0;padding:1.25rem;border-radius:16px;margin-bottom:1.5rem;transform:none;cursor:default;">
        <h3 style="margin:0 0 1rem;font-size:1rem;display:flex;justify-content:space-between;align-items:center;">
            <span>ملخص الطلب</span>
            <a href="/pages/cart.html" style="font-size:.8rem;color:var(--clr-accent);">تعديل السلة</a>
        </h3>
        ${items.map(i => `
        <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:.75rem;">
            <img src="${i.image}" alt="${i.name}" onerror="this.src='/assets/images/placeholder.svg'"
                 style="width:48px;height:60px;object-fit:cover;border-radius:8px;flex-shrink:0;">
            <div style="flex:1;min-width:0;">
                <p style="font-size:.85rem;font-weight:600;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i.name}</p>
                <p style="font-size:.75rem;color:var(--clr-text-muted);margin:0;">×${i.quantity} | مقاس: ${i.size ?? 'M'}</p>
            </div>
            <span style="font-weight:700;font-size:.9rem;font-family:var(--font-en);flex-shrink:0;">
                ${(i.price * i.quantity).toFixed(2)} ج.م</span>
        </div>`).join('')}
        <!-- Loyalty Widget -->
        <div id="loyalty-widget" style="background:var(--clr-surface-2);border-radius:12px;padding:1rem;margin-top:.75rem;border:1px solid var(--clr-border);">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem;">
                <div style="display:flex;align-items:center;gap:.5rem;">
                    <span style="font-size:1.2rem;">✨</span>
                    <h4 style="margin:0;font-size:.9rem;font-weight:700;">نقاط الولاء</h4>
                </div>
                <span id="loyalty-balance" style="font-weight:700;color:var(--clr-accent);font-family:var(--font-en);font-size:.9rem;">0 نقطة</span>
            </div>
            <p style="font-size:.75rem;color:var(--clr-text-muted);margin:0 0 .75rem;">استخدم نقاطك للحصول على خصم مباشر</p>
            
            <div style="display:flex;gap:.5rem;opacity:0.5;pointer-events:none;" id="loyalty-actions">
                <input type="number" id="loyalty-input" placeholder="عدد النقاط" style="flex:1;padding:.5rem;border-radius:8px;border:1px solid var(--clr-border);background:var(--clr-surface);font-family:var(--font-en);color:var(--clr-text-main);">
                <button class="btn btn-primary btn-sm" id="btn-redeem" type="button" style="min-width:70px;justify-content:center;">تطبيق</button>
                <button class="btn btn-outline btn-sm" id="btn-remove-points" type="button" style="display:none;min-width:70px;justify-content:center;">إلغاء</button>
            </div>
            <div id="loyalty-error" style="color:var(--clr-error);font-size:.75rem;margin-top:.5rem;display:none;"></div>
        </div>

        <div style="border-top:1px solid var(--clr-border);padding-top:.85rem;margin-top:1rem;">
            <div style="display:flex;justify-content:space-between;font-size:.88rem;margin-bottom:.4rem;">
                <span>الشحن</span>
                <span style="color:${shippingCost===0?'#22c55e':'inherit'}">${shippingCost===0?'مجاني 🎉':shippingCost+' ج.م'}</span>
            </div>
            <div id="discount-row" style="display:none;justify-content:space-between;font-size:.88rem;margin-bottom:.4rem;color:var(--clr-success);">
                <span>خصم النقاط</span>
                <span id="discount-val" style="font-family:var(--font-en);">-0 ج.م</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-weight:800;font-size:1.15rem;">
                <span>الإجمالي</span>
                <span id="final-total" style="color:var(--clr-accent);" data-original="${total}">${total.toFixed(2)} ج.م</span>
            </div>
        </div>
    </div>

    <style>
        .co-section-title { font-size:1.15rem; font-weight:800; margin:0 0 1.25rem; display:flex; align-items:center; gap:.5rem; }
        .co-input-group { display:flex; flex-direction:column; gap:.4rem; margin-bottom:1rem; }
        .co-input-group label { font-size:.8rem; font-weight:700; color:var(--clr-text-muted); }
        .co-input-group input, .co-input-group select, .co-input-group textarea {
            background: var(--clr-surface-2); border: 2px solid transparent; 
            padding: .9rem 1rem; border-radius: 12px; color: var(--clr-text-main);
            font-family: inherit; transition: all .25s ease; width: 100%; box-sizing: border-box;
        }
        .co-input-group input:focus, .co-input-group select:focus, .co-input-group textarea:focus {
            border-color: var(--clr-accent); background: var(--clr-surface); outline: none; box-shadow: 0 0 0 4px var(--accent-glow);
        }
        
        .co-pay-method {
            display: flex; flex-direction: column; padding: 1.25rem;
            border: 2px solid var(--clr-surface-2); border-radius: 16px;
            background: var(--clr-surface); position: relative; overflow: hidden;
            transition: all .25s ease; cursor: pointer;
        }
        .co-pay-method:hover { border-color: color-mix(in srgb, var(--clr-accent) 50%, transparent); }
        .co-pay-method.active {
            border-color: var(--clr-accent); 
            background: color-mix(in srgb, var(--clr-accent) 4%, var(--clr-surface)); 
            box-shadow: 0 0 0 1px var(--clr-accent);
        }

        .co-pay-header {
            display: flex; align-items: center; cursor: pointer; width: 100%; margin: 0;
        }
        .co-pay-text-icon {
            display: flex; align-items: center; gap: 1rem; flex: 1;
        }
        .co-pay-icon { font-size: 1.8rem; flex-shrink:0; text-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .co-pay-text { flex: 1; }
        .co-pay-text h4 { margin: 0 0 .2rem; font-size: 1.05rem; font-weight: 800; color: var(--clr-text-main); }
        .co-pay-text p { margin: 0; font-size: .8rem; color: var(--clr-text-muted); }

        .co-radio-circle {
            width: 22px; height: 22px; border-radius: 50%;
            border: 2px solid var(--clr-border);
            position: relative; transition: all .25s var(--ease-spring);
            margin-inline-start: auto; 
        }
        .co-pay-method.active .co-radio-circle { border-color: var(--clr-accent); }
        .co-radio-circle::after {
            content: ''; position: absolute; inset: 4px;
            background: var(--clr-accent); border-radius: 50%;
            transform: scale(0); transition: transform .25s var(--ease-spring);
        }
        .co-pay-method.active .co-radio-circle::after { transform: scale(1); }
        input[type="radio"].hidden-radio { position: absolute; opacity: 0; pointer-events: none; }
        
        .co-pay-details {
            height: 0; opacity: 0; margin-top: 0; overflow: hidden;
            transition: all .35s cubic-bezier(0.16, 1, 0.3, 1);
        }
    </style>

    <!-- Payment Methods First -->
    <div class="product-card" style="padding:1.75rem;border-radius:24px;flex-direction:column;gap:1.5rem;margin-bottom:1.5rem;transform:none;cursor:default;">
        <h2 class="co-section-title"><span style="font-size:1.6rem">💳</span> طريقة الدفع</h2>
        <div style="display:flex;flex-direction:column;gap:1rem;" id="payment-methods-grid">
            
            <div class="co-pay-method active">
                <label class="co-pay-header">
                    <input type="radio" name="payment" value="cod" checked class="hidden-radio">
                    <div class="co-pay-text-icon">
                        <div class="co-pay-icon">💵</div>
                        <div class="co-pay-text">
                            <h4>الدفع عند الاستلام (COD)</h4>
                            <p>ادفع نقداً لمندوب الشحن عند استلام طلبك بأمان</p>
                        </div>
                    </div>
                    <div class="co-radio-circle"></div>
                </label>
                <div class="co-pay-details">
                    <div style="background:var(--clr-surface-2);padding:1rem;border-radius:12px;font-size:.85rem;color:var(--clr-text-muted);border:1px dashed var(--clr-border);">
                        سيتم التواصل معك هاتفياً لتأكيد الطلب قبل شحنه. لا توجد مصاريف إضافية على هذه الخدمة.
                    </div>
                </div>
            </div>

            <div class="co-pay-method">
                <label class="co-pay-header">
                    <input type="radio" name="payment" value="vodafone" class="hidden-radio">
                    <div class="co-pay-text-icon">
                        <div class="co-pay-icon">📱</div>
                        <div class="co-pay-text">
                            <h4>فودافون كاش</h4>
                            <p>سيتم تحويلك لصفحة الدفع السريع والآمن</p>
                        </div>
                    </div>
                    <div class="co-radio-circle"></div>
                </label>
                <div class="co-pay-details">
                    <div class="co-input-group" style="margin-bottom:0;">
                        <input type="tel" id="voda_num" placeholder="رقم محفظة فودافون كاش (مثال: 010xxxxxxxx)" dir="ltr" style="background:var(--clr-surface-2);border:1px solid var(--clr-border);">
                    </div>
                </div>
            </div>

            <div class="co-pay-method">
                <label class="co-pay-header">
                    <input type="radio" name="payment" value="card" class="hidden-radio">
                    <div class="co-pay-text-icon">
                        <div class="co-pay-icon">💳</div>
                        <div class="co-pay-text">
                            <h4>البطاقة البنكية</h4>
                            <p>فيزا، ماستركارد، وميزة (تشفير آمن بنسبة 100%)</p>
                        </div>
                    </div>
                    <div class="co-radio-circle"></div>
                </label>
                <div class="co-pay-details">
                    <div style="display:flex;flex-direction:column;gap:.75rem;">
                        <input type="text" id="card_num" placeholder="رقم البطاقة (16 رقم)" dir="ltr" class="co-input-group" style="padding:.9rem;border-radius:8px;border:1px solid var(--clr-border);background:var(--clr-surface-2);">
                        <div style="display:flex;gap:.75rem;">
                            <input type="text" id="card_exp" placeholder="MM/YY" dir="ltr" style="flex:1;padding:.9rem;border-radius:8px;border:1px solid var(--clr-border);background:var(--clr-surface-2);">
                            <input type="text" id="card_cvv" placeholder="CVV" dir="ltr" style="flex:1;padding:.9rem;border-radius:8px;border:1px solid var(--clr-border);background:var(--clr-surface-2);">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Shipping Form -->
    <div class="product-card" style="padding:1.75rem;border-radius:24px;flex-direction:column;transform:none;cursor:default;">
        <h2 class="co-section-title"><span style="font-size:1.6rem">📍</span> بيانات الشحن</h2>
        
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:0 1rem;">
            <div class="co-input-group">
                <label>الاسم الأول</label>
                <input type="text" id="fname" placeholder="محمد" autocomplete="given-name">
            </div>
            <div class="co-input-group">
                <label>الاسم الأخير</label>
                <input type="text" id="lname" placeholder="أحمد" autocomplete="family-name">
            </div>
        </div>

        <div class="co-input-group">
            <label>رقم الهاتف</label>
            <input type="tel" id="phone" placeholder="01xxxxxxxxx" autocomplete="tel" dir="ltr">
        </div>

        <div class="co-input-group" id="custom-city-wrapper" style="margin-bottom:0;">
            <label>المحافظة / المنطقة</label>
            <div id="city-trigger" tabindex="0" style="background:var(--clr-surface-2);border:2px solid transparent;padding:.9rem 1rem;border-radius:12px;color:var(--clr-text-main);cursor:pointer;display:flex;justify-content:space-between;align-items:center;transition:border-color .2s ease;">
                <span id="city-label">اختر وجهة الشحن...</span>
                <span id="city-arrow" style="transition:transform .2s ease;font-size:.8rem;">▼</span>
            </div>
            <div id="city-dropdown" style="display:none;background:color-mix(in srgb, var(--clr-surface-2) 40%, transparent);border:1px solid var(--clr-border);border-radius:12px;margin-top:.5rem;max-height:220px;overflow-y:auto;box-shadow:inset 0 2px 8px rgba(0,0,0,0.05);transition:all .3s ease;">
                ${['القاهرة','الجيزة','الإسكندرية','الدقهلية','البحيرة',
                   'الشرقية','القليوبية','المنوفية','الغربية','كفر الشيخ',
                   'الإسماعيلية','بورسعيد','السويس','الفيوم','بني سويف',
                   'المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان'].map(c =>
                    `<div class="city-opt" data-value="${c}" style="padding:.75rem 1rem;cursor:pointer;border-bottom:1px solid var(--clr-border);font-size:.9rem;transition:background .15s ease;">${c}</div>`
                ).join('')}
            </div>
            <input type="hidden" id="city" value="">
        </div>

        <div class="co-input-group">
            <label>العنوان بالتفصيل</label>
            <textarea id="address" rows="3" placeholder="الشارع، رقم العمارة، الدور، الشقة (أضف أي علامة مميزة إذا أمكن)"></textarea>
        </div>

        <div class="co-input-group">
            <label>رقم هاتف احتياطي (اختياري)</label>
            <input type="tel" id="alt_phone" placeholder="لضمان سهولة تواصل المندوب معك" dir="ltr">
        </div>

        <button id="place-order-btn" class="btn btn-primary btn-lg"
                style="width:100%;margin-top:1.5rem;justify-content:center;font-size:1.1rem;letter-spacing:.02em;">
            تأكيد الطلب 🚀
        </button>
        <p style="text-align:center;font-size:.8rem;color:var(--clr-text-muted);margin-top:1rem;font-weight:700;">
            <span style="color:#22c55e;">🔒</span> كل بياناتك محمية ومشفرة بتقنية SSL العالية
        </p>
    </div>`;

    _bind();
}

function _bind() {
    const btn = document.getElementById('place-order-btn');
    if (!btn) return;

    // ── Loyalty Logic ──
    const finalTotalEl = document.getElementById('final-total');
    let finalBaseTotal = parseFloat(finalTotalEl?.dataset.original || '0');
    let appliedLoyaltyPoints = 0;
    
    try {
        const maxPoints = LoyaltyService.getPoints();
        const actionsBox= document.getElementById('loyalty-actions');
        const balText   = document.getElementById('loyalty-balance');
        const inputPts  = document.getElementById('loyalty-input');
        const btnRedeem = document.getElementById('btn-redeem');
        const btnRemove = document.getElementById('btn-remove-points');
        const txtError  = document.getElementById('loyalty-error');
        const rowDisc   = document.getElementById('discount-row');
        const valDisc   = document.getElementById('discount-val');

        if (balText) {
            balText.textContent = `${maxPoints} نقطة`;
            if (maxPoints > 0) {
                actionsBox.style.opacity = '1';
                actionsBox.style.pointerEvents = 'all';
            }
        }

        if (btnRedeem) {
            btnRedeem.addEventListener('click', () => {
                const requested = parseInt(inputPts.value) || 0;
                txtError.style.display = 'none';

                if (requested <= 0) return;
                if (requested > maxPoints) {
                    txtError.textContent = 'رصيد نقاطك غير كافٍ.';
                    txtError.style.display = 'block';
                    return;
                }
                const maxUsablePoints = Math.floor(finalBaseTotal); // 1 pt = 1 EGP
                if (requested > maxUsablePoints) {
                    txtError.textContent = 'لا يمكنك استخدام نقاط تتجاوز قيمة الطلب.';
                    txtError.style.display = 'block';
                    return;
                }

                appliedLoyaltyPoints = requested;
                inputPts.disabled = true;
                btnRedeem.style.display = 'none';
                btnRemove.style.display = 'flex';

                const discount = appliedLoyaltyPoints * 1; 
                rowDisc.style.display = 'flex';
                valDisc.textContent = `-${discount.toFixed(2)} ج.م`;

                const newTotal = Math.max(0, finalBaseTotal - discount);
                finalTotalEl.textContent = `${newTotal.toFixed(2)} ج.م`;
            });

            btnRemove.addEventListener('click', () => {
                appliedLoyaltyPoints = 0;
                inputPts.disabled = false;
                inputPts.value = '';
                btnRedeem.style.display = 'flex';
                btnRemove.style.display = 'none';
                txtError.style.display = 'none';

                rowDisc.style.display = 'none';
                finalTotalEl.textContent = `${finalBaseTotal.toFixed(2)} ج.م`;
            });
        }
    } catch(e) { console.error('Loyalty UI Error:', e); }

    // ── Restore form state ──
    try {
        const state = JSON.parse(sessionStorage.getItem('nsj_checkout')) || {};
        ['fname','lname','phone','city','address','alt_phone'].forEach(id => {
            const el = document.getElementById(id);
            if(el && state[id]) el.value = state[id];
        });
        if (state.payment) {
            const r = document.querySelector(`input[name="payment"][value="${state.payment}"]`);
            if (r) {
                r.checked = true;
                const parent = r.closest('.co-pay-method');
                if (parent) {
                    document.querySelectorAll('.co-pay-method').forEach(l=>l.classList.remove('active'));
                    parent.classList.add('active');
                }
            }
        }
    } catch(e){}

    // Save form state on input
    const saveState = () => {
        try {
            const state = {
                fname: document.getElementById('fname')?.value,
                lname: document.getElementById('lname')?.value,
                phone: document.getElementById('phone')?.value,
                city: document.getElementById('city')?.value,
                address: document.getElementById('address')?.value,
                alt_phone: document.getElementById('alt_phone')?.value,
                payment: document.querySelector('input[name="payment"]:checked')?.value
            };
            sessionStorage.setItem('nsj_checkout', JSON.stringify(state));
        } catch(e){}
    };
    document.getElementById('checkout-root')?.addEventListener('input', saveState);

    // Dynamic Payment Methods toggling
    document.querySelectorAll('input[name="payment"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            document.querySelectorAll('.co-pay-details').forEach(d => {
                d.style.height = '0';
                d.style.opacity = '0';
                d.style.marginTop = '0';
            });
            document.querySelectorAll('.co-pay-method').forEach(m => m.classList.remove('active'));
            
            const methodWrapper = e.target.closest('.co-pay-method');
            if (methodWrapper) methodWrapper.classList.add('active');

            const details = methodWrapper?.querySelector('.co-pay-details');
            if (details) {
                details.style.height = details.scrollHeight + 'px';
                details.style.opacity = '1';
                details.style.marginTop = '.8rem';
            }
            saveState();
        });
    });
    // Trigger initial expansion if needed
    setTimeout(() => {
        const checked = document.querySelector('input[name="payment"]:checked');
        if (checked) checked.dispatchEvent(new Event('change'));
    }, 50);

    // Custom City Dropdown Logic
    const cityWrapper = document.getElementById('custom-city-wrapper');
    const cityTrigger = document.getElementById('city-trigger');
    const cityLabel = document.getElementById('city-label');
    const cityDropdown = document.getElementById('city-dropdown');
    const cityInput = document.getElementById('city');
    const cityArrow = document.getElementById('city-arrow');

    cityTrigger?.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = cityDropdown.style.display === 'block';
        cityDropdown.style.display = isOpen ? 'none' : 'block';
        cityArrow.style.transform = isOpen ? 'rotate(0)' : 'rotate(180deg)';
        cityTrigger.style.borderColor = isOpen ? 'transparent' : 'var(--clr-accent)';
    });

    document.querySelectorAll('.city-opt').forEach(opt => {
        opt.addEventListener('click', (e) => {
            document.querySelectorAll('.city-opt').forEach(o => { o.style.background=''; o.style.color=''; o.style.fontWeight='normal'; });
            opt.style.background = 'var(--clr-surface)';
            opt.style.color = 'var(--clr-accent)';
            opt.style.fontWeight = 'bold';
            if (cityInput) cityInput.value = opt.dataset.value;
            if (cityLabel) cityLabel.textContent = opt.dataset.value;
            if (cityDropdown) cityDropdown.style.display = 'none';
            if (cityArrow) cityArrow.style.transform = 'rotate(0)';
            if (cityTrigger) cityTrigger.style.borderColor = 'transparent';
            saveState(); // save session
        });
        opt.addEventListener('mouseenter', () => { if(cityInput?.value !== opt.dataset.value) opt.style.background='var(--clr-surface)'; });
        opt.addEventListener('mouseleave', () => { if(cityInput?.value !== opt.dataset.value) opt.style.background=''; });
    });

    document.addEventListener('click', (e) => {
        if (cityDropdown && cityDropdown.style.display === 'block' && cityWrapper && !cityWrapper.contains(e.target)) {
            cityDropdown.style.display = 'none';
            cityArrow.style.transform = 'rotate(0)';
            cityTrigger.style.borderColor = 'transparent';
        }
    });

    // Restore city label
    if (cityInput && cityInput.value && cityLabel) {
        cityLabel.textContent = cityInput.value;
        const o = Array.from(document.querySelectorAll('.city-opt')).find(x => x.dataset.value === cityInput.value);
        if (o) {
            o.style.background = 'var(--clr-surface)';
            o.style.color = 'var(--clr-accent)';
            o.style.fontWeight = 'bold';
        }
    }

    btn.addEventListener('click', () => {
        const fname   = document.getElementById('fname')?.value?.trim();
        const phone   = document.getElementById('phone')?.value?.trim();
        const city    = document.getElementById('city')?.value;
        const address = document.getElementById('address')?.value?.trim();
        const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value || 'cod';

        const notifyErr = (msg) => {
            btn.textContent = msg;
            btn.style.background = '#f59e0b';
            setTimeout(() => { btn.textContent = 'تأكيد الطلب 🚀'; btn.style.background = ''; }, 2500);
        };

        if (paymentMethod === 'vodafone' && !document.getElementById('voda_num')?.value?.trim()) return notifyErr('⚠️ أدخل رقم محفظة فودافون كاش');
        if (paymentMethod === 'card') {
            if (!document.getElementById('card_num')?.value?.trim() || !document.getElementById('card_exp')?.value?.trim() || !document.getElementById('card_cvv')?.value?.trim()) {
                return notifyErr('⚠️ يجب إدخال بيانات البطاقة البنكية كاملة');
            }
        }

        if (!fname || !phone || !city || !address) {
            return notifyErr('⚠️ يرجى تعبئة جميع الحقول الأساسية');
        }

        btn.disabled    = true;
        btn.textContent = 'جارِ تأكيد الطلب...';

        const orderData = {
            payment_method: document.querySelector('input[name="payment"]:checked')?.value || 'cod',
            payment_method_title: document.querySelector('input[name="payment"]:checked')?.value === 'cod' ? 'Cash on Delivery' : 'Credit Card',
            billing: {
                first_name: fname,
                last_name: document.getElementById('lname')?.value?.trim() || '',
                address_1: address,
                city: city,
                state: city,
                postcode: '00000',
                country: 'EG',
                email: 'customer@placeholder.com', // Would normally be collected
                phone: phone
            },
            shipping: {
                first_name: fname,
                last_name: document.getElementById('lname')?.value?.trim() || '',
                address_1: address,
                city: city,
                state: city,
                postcode: '00000',
                country: 'EG'
            },
            line_items: CartService.getCartSummary().items.map(i => ({
                product_id: i.product_id,
                quantity: i.quantity,
                variation_id: null // Replace with actual if using variations
            }))
        };

        OrderService.createOrder(orderData)
            .then(res => {
                CartService.clearCart();

                // --- Process Loyalty Earn & Burn ---
                try {
                    if (appliedLoyaltyPoints > 0) {
                        LoyaltyService.redeemPoints(appliedLoyaltyPoints, res.id);
                    }
                    const amountPaid = Math.max(0, finalBaseTotal - appliedLoyaltyPoints);
                    LoyaltyService.addPoints(amountPaid, res.id);
                } catch(e) { console.error('Loyalty execution error', e); }
                // -----------------------------------

                // 🛑 LocalStorage Hack (simulate backend persistence)
                try {
                    const savedOrders = JSON.parse(localStorage.getItem('app_my_orders')) || {};
                    savedOrders[`NSJ-${res.id}`] = {
                        id: `NSJ-${res.id}`,
                        status: 'تم استلام الطلب ✅',
                        date: new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }),
                        amount: finalBaseTotal.toFixed(2) + ' ج.م', // Use finalBaseTotal here, as discount is handled by LoyaltyService
                        customer: { name: fname + ' ' + (document.getElementById('lname')?.value?.trim()||'').trim(), phone: phone, altPhone: document.getElementById('alt_phone')?.value?.trim(), city: city, address: address },
                        steps: [
                            { icon:'✅', label:'تم استلام الطلب', done: true, date: 'الآن' },
                            { icon:'📦', label:'قيد التحضير', done: false, date: '—' },
                            { icon:'🚚', label:'تم التسليم لشركة الشحن', done: false, date: '—' },
                            { icon:'📍', label:'في الطريق إليك', done: false, date: '—' },
                            { icon:'🏠', label:'تم التسليم', done: false, date: '—' },
                        ]
                    };
                    localStorage.setItem('app_my_orders', JSON.stringify(savedOrders));
                } catch(e) { console.error(e); }

                const finalHtml = `
                <div style="text-align:center;padding:3rem 1rem;animation:fade-up .5s ease both;">
                    <div style="margin-bottom:1rem;display:flex;justify-content:center;color:var(--clr-success);">
                        <svg width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 4px 12px rgba(34,197,94,.4));"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                    </div>
                    <h2 style="margin-bottom:.5rem;font-size:1.8rem;color:var(--clr-success);">تم تأكيد طلبك بنجاح!</h2>
                    <p style="color:var(--clr-text-muted);max-width:420px;margin:.5rem auto 2rem;font-size:1rem;line-height:1.6;">
                        شكراً لك يا <strong>${fname}</strong>! طلبك قيد المعالجة الآن وسيتم شحنه قريباً إلى ${city}.<br>
                        الرقم المرجعي لطلبك هو:
                    </p>
                    
                    <div style="background:var(--clr-surface-2);border:2px dashed var(--clr-accent);border-radius:16px;padding:1.25rem;margin:0 auto 2rem;max-width:300px;position:relative;">
                        <span style="font-family:var(--font-en);font-size:1.8rem;font-weight:900;letter-spacing:2px;color:var(--clr-text-main);">NSJ-${res.id}</span>
                        <p style="margin:.5rem 0 0;font-size:.75rem;color:var(--clr-accent);font-weight:700;">احتفظ بهذا الرقم لتتبع طلبك 📌</p>
                    </div>

                    <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;">
                        <a href="/pages/order-tracking.html?order_id=NSJ-${res.id}" class="btn btn-primary" style="min-width:180px;justify-content:center;">تتبع الطلب</a>
                        <a href="/pages/catalog.html" class="btn btn-outline" style="min-width:180px;justify-content:center;">مواصلة التسوق</a>
                    </div>
                </div>`;
                
                try {
                    sessionStorage.setItem('last_order_successHTML', finalHtml);
                } catch(e){}

                root.innerHTML = finalHtml;
            })
            .catch(err => {
                btn.disabled = false;
                btn.textContent = 'حدث خطأ، يرجى المحاولة لاحقاً';
                btn.style.background = '#ef4444';
                setTimeout(() => {
                    btn.textContent = 'تأكيد الطلب';
                    btn.style.background = '';
                }, 3000);
            });
    });
}

render();
