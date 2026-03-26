export default function Footer() {
    const currentYear = new Date().getFullYear();
    
    return `
        <div class="container footer-grid">
            <div class="footer-col">
                <a href="/" data-link class="logo mb-4">
                    <span style="color: var(--clr-accent)">ستور</span>
                    <span style="font-weight: 300">أنيق</span>
                </a>
                <p>وجهتك الأولى للأناقة العصرية والملابس ذات الجودة العالية. نجمع لك أحدث صيحات الموضة.</p>
            </div>
            
            <div class="footer-col">
                <h4>تسوق الآن</h4>
                <ul>
                    <li><a href="/products?category=men" data-link>قسم الرجال</a></li>
                    <li><a href="/products?category=women" data-link>قسم النساء</a></li>
                    <li><a href="/products?sale=true" data-link>عروض اليوم</a></li>
                    <li><a href="/outfit-builder" data-link>تنسيق طقم</a></li>
                </ul>
            </div>
            
            <div class="footer-col">
                <h4>خدمة العملاء</h4>
                <ul>
                    <li><a href="/order-tracking" data-link>تتبع طلبك</a></li>
                    <li><a href="#">سياسة الاسترجاع</a></li>
                    <li><a href="#">الأسئلة الشائعة</a></li>
                    <li><a href="#">دليل المقاسات</a></li>
                </ul>
            </div>
            
            <div class="footer-col">
                <h4>تواصل معنا</h4>
                <p class="en-num">contact@anq-store.com</p>
                <p class="en-num">+20 123 456 7890</p>
                <div class="mt-4" style="display: flex; gap: var(--space-4)">
                    <a href="#" aria-label="فيسبوك">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
                    </a>
                    <a href="#" aria-label="انستجرام">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
                    </a>
                </div>
            </div>
        </div>
        
        <div class="footer-bottom">
            <div class="container">
                <p>&copy; ${currentYear} ستور أنيق. جميع الحقوق محفوظة.</p>
            </div>
        </div>
    `;
}
