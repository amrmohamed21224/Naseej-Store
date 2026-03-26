/**
 * Footer Component — Shared Footer
 * File: src/components/footer.js
 */

export function mountFooter() {
    const el = document.getElementById('footer');
    if (!el) return;

    el.innerHTML = `
    <footer class="footer">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-col" style="max-width:300px;">
                    <a href="/pages/index.html" class="logo" style="display:flex;align-items:center;gap:.75rem;margin-bottom:1.5rem;transition:transform var(--t-spring);">
                        <img src="/assets/images/logo.JPG" alt="نسيج" style="height:56px;width:auto;object-fit:contain;border-radius:var(--radius-sm);box-shadow:var(--shadow-sm);">
                        <span style="font-family: 'Cairo', sans-serif; font-weight: 900; font-size: 2.2rem; letter-spacing: -0.02em; background: var(--gradient-brand); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;">نسيج</span>
                    </a>
                    <p style="font-size:.85rem;color:var(--clr-text-muted);line-height:1.7;">
                        وجهتك الأولى للأزياء الفاخرة التي تعكس شخصيتك الفريدة. تصميم عصري يعانق جودة لا تُضاهى.
                    </p>
                </div>
                <div class="footer-col">
                    <h4>تسوق</h4>
                    <ul>
                        <li><a href="/pages/catalog.html">جميع المنتجات</a></li>
                        <li><a href="/pages/catalog.html?orderby=popularity">الأكثر مبيعاً</a></li>
                        <li><a href="/pages/outfit-builder.html">منشئ الإطلالة</a></li>
                        <li><a href="/pages/wishlist.html">المفضلة</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h4>خدمة العملاء</h4>
                    <ul>
                        <li><a href="/pages/order-tracking.html">تتبع الطلب</a></li>
                        <li><a href="/pages/checkout.html">إتمام الشراء</a></li>
                        <li><a href="#">سياسة الإرجاع</a></li>
                        <li><a href="#">تواصل معنا</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h4>تواصل معنا</h4>
                    <ul style="display:flex;flex-direction:column;gap:.5rem;">
                        <li><a href="#" style="display:flex;align-items:center;gap:.5rem;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg> واتساب</a></li>
                        <li><a href="#" style="display:flex;align-items:center;gap:.5rem;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg> إنستغرام</a></li>
                        <li><a href="#" style="display:flex;align-items:center;gap:.5rem;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg> فيسبوك</a></li>
                        <li><a href="#" style="display:flex;align-items:center;gap:.5rem;"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg> البريد الإلكتروني</a></li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom">
                <p>© ${new Date().getFullYear()} نسيج — صُمم بأعلى معايير الجودة.</p>
            </div>
        </div>
    </footer>`;
}
