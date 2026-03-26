/**
 * Header Component — Shared Navigation Bar
 * File: src/components/header.js
 *
 * Usage in every HTML page:
 *   <div id="header"></div>
 *   <script type="module" src="/src/main.js"></script>
 *
 * The header auto-detects the current page and marks the active nav link.
 */

import { appStore } from '../core/AppState.js';

const NAV_LINKS = [
    { label: 'الرئيسية',     href: '/pages/index.html',          match: /index\.html|^\/$/ },
    { label: 'المنتجات',     href: '/pages/catalog.html',         match: /catalog/ },
    { label: 'منشئ الإطلالة', href: '/pages/outfit-builder.html',  match: /outfit-builder/ },
    { label: 'المفضلة',      href: '/pages/wishlist.html',         match: /wishlist/ },
    { label: 'السلة',        href: '/pages/cart.html',            match: /cart/, badge: true },
    { label: 'تتبع الطلب',   href: '/pages/order-tracking.html',  match: /order-tracking/ },
];

function _getCartCount() {
    return (appStore.state.cart ?? []).reduce((sum, item) => sum + (item.quantity ?? 1), 0);
}

function _getCurrentPage() {
    return window.location.pathname + window.location.search;
}

function _buildNav() {
    const path     = _getCurrentPage();
    const cartCount = _getCartCount();

    return `
    <header class="header" id="site-header">
        <div class="container header-inner">

            <!-- Logo -->
            <a href="/pages/index.html" class="logo" style="display:flex;align-items:center;gap:.5rem;transition:transform var(--t-spring);" aria-label="نسيج — الرئيسية">
                <img src="/assets/images/logo.JPG" alt="نسيج" style="height: 48px; width: auto; object-fit: contain; border-radius: var(--radius-sm); box-shadow: var(--shadow-sm);">
                <span style="font-family: 'Cairo', sans-serif; font-weight: 900; font-size: 1.8rem; letter-spacing: -0.02em; background: var(--gradient-brand); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;">نسيج</span>
            </a>


            <!-- Desktop Navigation -->
            <nav aria-label="التنقل الرئيسي">
                <ul class="nav-links" id="nav-links">
                    ${NAV_LINKS.map(link => {
                        const isActive = link.match.test(path);
                        const badge    = link.badge && cartCount > 0
                            ? `<span class="nav-badge">${cartCount}</span>`
                            : '';
                        return `<li>
                            <a href="${link.href}"
                               class="${isActive ? 'active' : ''}"
                               ${isActive ? 'aria-current="page"' : ''}>
                                ${link.label}${badge}
                            </a>
                        </li>`;
                    }).join('')}
                </ul>
            </nav>

            <!-- Actions -->
            <div class="header-actions">

                <!-- Theme Toggle -->
                <button class="icon-btn" id="theme-toggle" aria-label="تبديل المظهر" title="تبديل الوضع">
                    <span id="theme-icon">${document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'}</span>
                </button>

                <!-- Cart (mobile shortcut) -->
                <a href="/pages/cart.html" class="icon-btn" aria-label="السلة" id="header-cart-btn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                    ${cartCount > 0 ? `<span class="badge" id="cart-badge">${cartCount}</span>` : `<span class="badge" id="cart-badge" style="display:none">0</span>`}
                </a>

                <!-- Hamburger (mobile) -->
                <button class="icon-btn hamburger" id="hamburger-btn" aria-label="فتح القائمة" aria-expanded="false">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <line id="ham-top"    x1="3" y1="6"  x2="21" y2="6"/>
                        <line id="ham-mid"    x1="3" y1="12" x2="21" y2="12"/>
                        <line id="ham-bottom" x1="3" y1="18" x2="21" y2="18"/>
                    </svg>
                </button>
            </div>
        </div>

        <!-- Mobile Drawer -->
        <nav id="mobile-menu" class="mobile-menu" aria-hidden="true">
            <ul>
                ${NAV_LINKS.map(link => {
                    const isActive = link.match.test(path);
                    const badge    = link.badge && cartCount > 0
                        ? ` <span class="nav-badge">${cartCount}</span>` : '';
                    return `<li>
                        <a href="${link.href}" class="${isActive ? 'active' : ''}">
                            ${link.label}${badge}
                        </a>
                    </li>`;
                }).join('')}
            </ul>
        </nav>
    </header>

    <style>
    /* ── Mobile menu ── */
    .mobile-menu {
        display: none;
        flex-direction: column;
        background: var(--clr-surface);
        border-top: 1px solid var(--clr-border);
        padding: 1rem 1.5rem 1.5rem;
        animation: slide-down .25s var(--ease-out) both;
        border-radius: 0 0 24px 24px;
    }
    .mobile-menu.open { display: flex; }
    .mobile-menu ul   { list-style: none; display: flex; flex-direction: column; gap: .25rem; }
    .mobile-menu a    {
        display: block;
        padding: .7rem 1rem;
        border-radius: var(--radius-md);
        font-weight: 600;
        color: var(--clr-text-muted);
        transition: background var(--t-fast), color var(--t-fast);
    }
    .mobile-menu a:hover,
    .mobile-menu a.active { background: var(--clr-surface-2); color: var(--clr-text-main); }
    .hamburger { display: flex; }
    @media(min-width:768px) { .hamburger { display: none; } }

    /* ── Nav badge ── */
    .nav-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 18px;
        padding-inline: 4px;
        background: var(--clr-error);
        color: #fff;
        font-size: 10px;
        font-weight: 700;
        font-family: var(--font-en, monospace);
        border-radius: 999px;
        margin-inline-start: 4px;
        vertical-align: middle;
    }

    @keyframes slide-down {
        from { opacity: 0; transform: translateY(-8px); }
        to   { opacity: 1; transform: translateY(0); }
    }
    </style>`;
}

/**
 * Mount the header into #header element.
 * Called from main.js automatically.
 */
export function mountHeader() {
    const el = document.getElementById('header');
    if (!el) return;

    el.innerHTML = _buildNav();
    _bindHeaderEvents();
}

function _bindHeaderEvents() {
    // ── Scroll shadow ──────────────────────────────────────────────
    const siteHeader = document.getElementById('site-header');
    if (siteHeader) {
        const onScroll = () => siteHeader.classList.toggle('scrolled', window.scrollY > 10);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    // ── Hamburger ─────────────────────────────────────────────────
    const ham  = document.getElementById('hamburger-btn');
    const menu = document.getElementById('mobile-menu');
    if (ham && menu) {
        ham.addEventListener('click', () => {
            const open = menu.classList.toggle('open');
            ham.setAttribute('aria-expanded', String(open));
            menu.setAttribute('aria-hidden', String(!open));
        });
        // Close when any link inside is clicked
        menu.querySelectorAll('a').forEach(a =>
            a.addEventListener('click', () => {
                menu.classList.remove('open');
                ham.setAttribute('aria-expanded', 'false');
                menu.setAttribute('aria-hidden', 'true');
            })
        );
    }

    // ── Theme toggle ──────────────────────────────────────────────
    const themeBtn  = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const isDark = document.documentElement.dataset.theme === 'dark';
            const next   = isDark ? 'light' : 'dark';
            document.documentElement.dataset.theme = next;
            if (themeIcon) themeIcon.textContent = next === 'dark' ? '☀️' : '🌙';
            try { localStorage.setItem('app_theme', JSON.stringify(next)); } catch { /* quota */ }
        });
    }

    // ── Live cart badge update ────────────────────────────────────
    appStore.subscribe('cart', () => {
        const count = _getCartCount();
        const badge = document.getElementById('cart-badge');
        // Also update both desktop + mobile nav badges
        document.querySelectorAll('.nav-badge').forEach(el => { el.textContent = count; });
        if (badge) {
            badge.textContent    = count;
            badge.style.display  = count > 0 ? '' : 'none';
        }
    });
}
