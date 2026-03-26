/**
 * main.js — Global Bootstrap
 * File: src/main.js
 *
 * Included by EVERY HTML page via:
 *   <script type="module" src="/src/main.js"></script>
 *
 * Order of execution:
 *   1. Theme (sync — prevents FOUC)
 *   2. DOMContentLoaded → mount header, footer, chatbot
 *   3. Scroll-reveal observer
 */

import { appStore }       from './core/AppState.js';
import { mountHeader }    from './components/header.js';
import { mountFooter }    from './components/footer.js';
import { mountChatbot }   from './components/chatbot.js';
import { initLazyImages } from './utils/lazyImage.js';

// ── 1. Theme FOUC prevention (sync, before first paint) ───────────────
(function applyTheme() {
    try {
        const saved = localStorage.getItem('app_theme');
        document.documentElement.dataset.theme = saved ? JSON.parse(saved) : 'dark';
    } catch {
        document.documentElement.dataset.theme = 'dark';
    }
})();

// ── 2. Bootstrap once DOM is ready ────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // ── Inject Favicon dynamically ──
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/jpeg';
        document.head.appendChild(link);
    }
    link.href = '/assets/images/logo.JPG';
    // ───────────────────────────────

    mountHeader();
    mountFooter();
    mountChatbot();          // ← inline chat panel, no window.open
    initLazyImages(document);
    _initScrollReveal();
});

// ── 3. Scroll-reveal ──────────────────────────────────────────────────
let _revealObserver = null;

export function initScrollReveal(root = document) {
    if (!_revealObserver) {
        // Inject CSS once
        if (!document.getElementById('reveal-css')) {
            const s = document.createElement('style');
            s.id = 'reveal-css';
            s.textContent = `
                .reveal {
                    opacity: 0;
                    transform: translateY(22px);
                    transition: opacity .5s ease, transform .5s ease;
                }
                .reveal.reveal-visible {
                    opacity: 1;
                    transform: none;
                }`;
            document.head.appendChild(s);
        }

        _revealObserver = new IntersectionObserver(
            (entries) => entries.forEach(e => {
                if (e.isIntersecting) {
                    e.target.classList.add('reveal-visible');
                    _revealObserver.unobserve(e.target);
                }
            }),
            { rootMargin: '0px 0px -50px 0px', threshold: 0.07 }
        );
    }
    root.querySelectorAll('.reveal:not(.reveal-visible)').forEach(el =>
        _revealObserver.observe(el)
    );
}

function _initScrollReveal() {
    initScrollReveal(document);
}

// Export store for page scripts
export { appStore };
