/**
 * Micro-interactions Controller
 * File: src/ui/Microinteractions.js
 *
 * Orchestrates:
 *  1. Scroll-triggered reveal animations (IntersectionObserver)
 *  2. Header scroll state (adds .scrolled class)
 *  3. Button ripple micro-interaction (CSS handles it, JS ensures proper origin)
 *  4. Wishlist heart pulse
 *  5. Add-to-cart success animation on the cart icon badge
 *  6. Input floating labels
 *  7. Tilt effect on product cards (requestAnimationFrame)
 */

import { throttle } from '../utils/performance.js';
import { batchDOM } from '../utils/performance.js';

export default class Microinteractions {

    constructor() {
        this._revealObserver  = null;
        this._cleanupFns      = [];
    }

    init() {
        this._initScrollReveal();
        this._initHeaderScroll();
        this._initCardTilt();
        this._initRipplePositioning();
        this._initCounterAnimation();
    }

    destroy() {
        this._cleanupFns.forEach(fn => fn());
        this._cleanupFns = [];
        this._revealObserver?.disconnect();
    }

    // ────────────────────────────────────────────────────────────────────
    // 1. Scroll Reveal — elements with class .reveal animate in when visible
    // ────────────────────────────────────────────────────────────────────
    _initScrollReveal() {
        if (!('IntersectionObserver' in window)) {
            // Degrade gracefully — just show everything
            document.querySelectorAll('.reveal').forEach(el => el.classList.add('revealed'));
            return;
        }

        this._revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;

                    // Stagger if inside a .stagger-parent
                    const siblings = entry.target.parentElement?.querySelectorAll('.reveal');
                    let delay = 0;
                    if (siblings && siblings.length > 1) {
                        const idx = [...siblings].indexOf(entry.target);
                        delay = Math.min(idx * 60, 480); // cap at 480ms
                    }

                    setTimeout(() => {
                        entry.target.classList.add('revealed');
                    }, delay);

                    this._revealObserver.unobserve(entry.target);
                });
            },
            { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
        );

        // Observe all current .reveal elements and re-observe after DOM updates
        const observe = () => {
            document.querySelectorAll('.reveal:not(.revealed)')
                .forEach(el => this._revealObserver.observe(el));
        };
        observe();

        // MutationObserver watches for new .reveal elements added dynamically
        const mutObs = new MutationObserver(() => observe());
        mutObs.observe(document.body, { childList: true, subtree: true });
        this._cleanupFns.push(() => mutObs.disconnect());
    }

    // ────────────────────────────────────────────────────────────────────
    // 2. Header — adds .scrolled class enabling glassmorphism depth change
    // ────────────────────────────────────────────────────────────────────
    _initHeaderScroll() {
        // Redundant: Handled correctly via `src/components/header.js`
    }

    // ────────────────────────────────────────────────────────────────────
    // 3. 3D Tilt on product cards (subtle perspective mouse-follow effect)
    // ────────────────────────────────────────────────────────────────────
    _initCardTilt() {
        const MAX_TILT = 5; // degrees

        const onMove = (e) => {
            const card = e.currentTarget;
            const rect  = card.getBoundingClientRect();
            const x     = (e.clientX - rect.left - rect.width  / 2) / (rect.width  / 2);
            const y     = (e.clientY - rect.top  - rect.height / 2) / (rect.height / 2);

            // rAF to avoid layout thrashing
            requestAnimationFrame(() => {
                card.style.setProperty('--tilt-x', `${(-y * MAX_TILT).toFixed(2)}deg`);
                card.style.setProperty('--tilt-y', `${( x * MAX_TILT).toFixed(2)}deg`);
                card.style.transform = `
                    translateY(-6px) scale(1.01)
                    perspective(700px)
                    rotateX(var(--tilt-x))
                    rotateY(var(--tilt-y))
                `;
            });
        };

        const onLeave = (e) => {
            const card = e.currentTarget;
            requestAnimationFrame(() => {
                card.style.transform = '';
            });
        };

        const attach = () => {
            document.querySelectorAll('.product-card:not([data-tilt])').forEach(card => {
                card.dataset.tilt = '1';
                card.addEventListener('mousemove', onMove);
                card.addEventListener('mouseleave', onLeave);
            });
        };
        attach();

        // Re-attach when new cards are added (after pagination / infinite scroll)
        const mutObs = new MutationObserver(attach);
        mutObs.observe(document.body, { childList: true, subtree: true });
        this._cleanupFns.push(() => mutObs.disconnect());
    }

    // ────────────────────────────────────────────────────────────────────
    // 4. Ripple — ensure ripple origin tracks click position precisely
    // CSS handles the animation; we just set --ripple-x and --ripple-y
    // ────────────────────────────────────────────────────────────────────
    _initRipplePositioning() {
        const handler = (e) => {
            const btn = e.target.closest('.btn');
            if (!btn) return;
            const rect = btn.getBoundingClientRect();
            btn.style.setProperty('--ripple-x', `${e.clientX - rect.left}px`);
            btn.style.setProperty('--ripple-y', `${e.clientY - rect.top}px`);
        };

        document.body.addEventListener('pointerdown', handler);
        this._cleanupFns.push(() => document.body.removeEventListener('pointerdown', handler));
    }

    // ────────────────────────────────────────────────────────────────────
    // 5. Animated counter — numbers count up when they enter the viewport
    // Usage: <span class="count-up" data-target="1234"></span>
    // ────────────────────────────────────────────────────────────────────
    _initCounterAnimation() {
        const run = (el) => {
            const target   = parseInt(el.dataset.target, 10);
            const duration = 1200;
            const start    = performance.now();

            const tick = (now) => {
                const elapsed  = now - start;
                const progress = Math.min(elapsed / duration, 1);
                // Ease-out curve
                const eased    = 1 - Math.pow(1 - progress, 3);
                el.textContent = Math.round(eased * target).toLocaleString('ar-EG');
                if (progress < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        };

        const obs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                run(entry.target);
                obs.unobserve(entry.target);
            });
        }, { threshold: 0.5 });

        document.querySelectorAll('.count-up[data-target]').forEach(el => obs.observe(el));
    }

    // ────────────────────────────────────────────────────────────────────
    // PUBLIC HELPERS — called by components on specific interactions
    // ────────────────────────────────────────────────────────────────────

    /**
     * Visually confirm an add-to-cart action on the cart icon.
     * Briefly pulses the badge and shakes the icon.
     */
    static cartPulse(cartIconEl) {
        if (!cartIconEl) return;
        cartIconEl.classList.remove('cart-added'); // reset
        requestAnimationFrame(() => {
            requestAnimationFrame(() => cartIconEl.classList.add('cart-added'));
        });
    }

    /**
     * Wishlist heart bounce — call after toggling.
     */
    static heartBounce(btnEl) {
        const heart = btnEl?.querySelector('.heart');
        if (!heart) return;
        heart.classList.remove('heart-beat');
        requestAnimationFrame(() => {
            requestAnimationFrame(() => heart.classList.add('heart-beat'));
        });
    }
}

// ── Singleton export — call init() once in app bootstrap ──────────────────
export const microinteractions = new Microinteractions();
