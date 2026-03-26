export default function Header() {
    return `
        <div class="header-inner container">
            <!-- Mobile Menu Toggle -->
            <button class="icon-btn mobile-menu-btn" aria-label="القائمة">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
            </button>

            <!-- Logo -->
            <a href="/" data-link class="logo">
                <span style="color: var(--clr-accent)">ستور</span>
                <span style="font-weight: 300">أنيق</span>
            </a>

            <!-- Navigation Links -->
            <nav>
                <ul class="nav-links">
                    <li><a href="/" data-link>الرئيسية</a></li>
                    <li><a href="/products?category=men" data-link>رجالي</a></li>
                    <li><a href="/products?category=women" data-link>حريمي</a></li>
                    <li><a href="/outfit-builder" data-link>تنسيق طقم</a></li>
                </ul>
            </nav>

            <!-- Actions (Theme, Cart, Points) -->
            <div class="header-actions">
                <!-- Loyalty Points -->
                <div class="loyalty-points" title="نقاط الولاء يمكنك استبدالها بخصم">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:16px;height:16px">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                    </svg>
                    <span id="header-points-count" class="en-num">0</span>
                </div>

                <!-- Dark Mode Toggle -->
                <button id="theme-toggle" class="icon-btn" aria-label="تبديل الوضع الليلي">
                    <svg class="moon-icon" style="display:none;" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                    </svg>
                    <svg class="sun-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                    </svg>
                </button>

                <!-- Wishlist -->
                <a href="/wishlist" data-link class="icon-btn" aria-label="المفضلة">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                    </svg>
                    <span id="header-wishlist-count" class="badge" style="display:none">0</span>
                </a>

                <!-- Cart -->
                <a href="/cart" data-link class="icon-btn" aria-label="سلة المشتريات">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                    </svg>
                    <span id="header-cart-count" class="badge">0</span>
                </a>
            </div>
        </div>
    `;
}

// Global script executed once in app.js
export function initThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    if(!btn) return;
    
    // Set initial icon
    const theme = localStorage.getItem('theme') || 'light';
    updateThemeIcon(theme, btn);
    
    btn.addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme, btn);
    });
}

export function applyTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    if(savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
    }
}

function updateThemeIcon(theme, btn) {
    const moon = btn.querySelector('.moon-icon');
    const sun = btn.querySelector('.sun-icon');
    if(theme === 'dark') {
        moon.style.display = 'none';
        sun.style.display = 'block';
    } else {
        moon.style.display = 'block';
        sun.style.display = 'none';
    }
}
