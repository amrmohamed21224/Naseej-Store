/**
 * SocialProof — Live activity notifications
 * File: src/components/social-proof.js
 *
 * Shows elegant popups like:
 *   "أحمد من القاهرة أضاف قميص لينن للسلة منذ دقيقتين"
 *   "12 شخص يشاهد هذا المنتج الآن"
 */

const NAMES = [
    'أحمد', 'محمد', 'خالد', 'عمر', 'يوسف', 'مصطفى', 'حسن', 'علي',
    'سارة', 'مريم', 'نور', 'ليلى', 'فاطمة', 'رنا', 'دينا', 'هناء',
];

const CITIES = [
    'القاهرة', 'الإسكندرية', 'الجيزة', 'أسيوط', 'المنصورة',
    'طنطا', 'الزقازيق', 'الإسماعيلية', 'دمياط', 'سوهاج',
];

const ACTIONS = [
    { icon: '🛒', tpl: (name, city, product) => `<b>${name}</b> من ${city} أضاف <b>${product}</b> للسلة` },
    { icon: '❤️', tpl: (name, city, product) => `<b>${name}</b> من ${city} أضاف <b>${product}</b> للمفضلة` },
    { icon: '👀', tpl: (name, city, product) => `<b>${name}</b> من ${city} يشاهد <b>${product}</b> الآن` },
    { icon: '✅', tpl: (name, city, product) => `<b>${name}</b> من ${city} اشترى <b>${product}</b> للتو` },
];

const PRODUCT_NAMES = [
    'قميص لينن أبيض', 'بنطلون جينز سليم', 'فستان سهرة فاخر',
    'تيشيرت قطن أسود', 'جاكيت جلد فاخر', 'تنورة ميدي زهرية',
    'حذاء رياضي خفيف', 'حقيبة جلد بني', 'قميص قطن ملون',
];

const AGO = ['منذ لحظات', 'منذ دقيقة', 'منذ دقيقتين', 'منذ 3 دقائق', 'منذ 5 دقائق'];

function _rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ── Inject CSS once ────────────────────────────────────────────────────────
const CSS_ID = 'sp-css';
function _injectCSS() {
    if (document.getElementById(CSS_ID)) return;
    const style = document.createElement('style');
    style.id = CSS_ID;
    style.textContent = `
    #sp-container {
        position: fixed;
        bottom: 5.5rem;
        left: 1.5rem;
        z-index: 9000;
        display: flex;
        flex-direction: column-reverse;
        gap: .7rem;
        pointer-events: none;
        width: min(340px, calc(100vw - 3rem));
    }
    .sp-toast {
        display: flex;
        align-items: center;
        gap: .85rem;
        padding: .75rem 1rem .75rem .85rem;
        background: color-mix(in srgb, var(--clr-surface, #fff) 88%, transparent);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid color-mix(in srgb, var(--clr-border, #e5e5e5) 50%, transparent);
        border-radius: 18px;
        box-shadow: 0 8px 32px rgba(0,0,0,.10), 0 1px 4px rgba(0,0,0,.05);
        pointer-events: auto;
        cursor: pointer;
        animation: sp-in .55s cubic-bezier(.34,1.56,.64,1) both;
        transition: transform .3s ease, box-shadow .3s ease;
    }
    .sp-toast:hover {
        transform: translateY(-3px) scale(1.02);
        box-shadow: 0 16px 40px rgba(0,0,0,.14);
    }
    .sp-toast.sp-out {
        animation: sp-out .4s ease forwards;
    }
    .sp-icon {
        font-size: 1.6rem;
        flex-shrink: 0;
        line-height: 1;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,.15));
    }
    .sp-body { flex: 1; min-width: 0; }
    .sp-text {
        font-size: .82rem;
        line-height: 1.45;
        color: var(--clr-text-main, #171717);
    }
    .sp-text b { font-weight: 700; }
    .sp-time {
        font-size: .72rem;
        color: var(--clr-text-muted, #737373);
        margin-top: .15rem;
        display: flex;
        align-items: center;
        gap: .3rem;
    }
    .sp-time::before {
        content: '';
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #22c55e;
        animation: sp-pulse 1.5s ease-in-out infinite;
        flex-shrink: 0;
    }
    .sp-close {
        background: none;
        border: none;
        color: var(--clr-text-muted, #737373);
        cursor: pointer;
        padding: .15rem;
        font-size: 1rem;
        line-height: 1;
        flex-shrink: 0;
        opacity: .6;
        transition: opacity .15s;
    }
    .sp-close:hover { opacity: 1; }
    @keyframes sp-in {
        from { opacity: 0; transform: translateX(-28px) scale(.9); }
        to   { opacity: 1; transform: translateX(0)    scale(1); }
    }
    @keyframes sp-out {
        from { opacity: 1; transform: translateX(0) scale(1); }
        to   { opacity: 0; transform: translateX(-20px) scale(.92); max-height: 0; margin: 0; padding: 0; }
    }
    @keyframes sp-pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50%       { opacity: .5; transform: scale(1.4); }
    }
    @media(max-width: 480px) {
        #sp-container { width: calc(100vw - 2rem); left: 1rem; }
    }
    `;
    document.head.appendChild(style);
}

// ── Container ──────────────────────────────────────────────────────────────
function _getContainer() {
    let el = document.getElementById('sp-container');
    if (!el) {
        el = document.createElement('div');
        el.id = 'sp-container';
        document.body.appendChild(el);
    }
    return el;
}

// ── Render one toast ───────────────────────────────────────────────────────
function _showToast() {
    const container = _getContainer();

    // Max 3 visible at a time
    const existing = container.querySelectorAll('.sp-toast');
    if (existing.length >= 3) {
        existing[existing.length - 1]?.classList.add('sp-out');
        setTimeout(() => existing[existing.length - 1]?.remove(), 400);
    }

    const action  = _rand(ACTIONS);
    const name    = _rand(NAMES);
    const city    = _rand(CITIES);
    const product = _rand(PRODUCT_NAMES);
    const ago     = _rand(AGO);

    const toast = document.createElement('div');
    toast.className = 'sp-toast';
    toast.innerHTML = `
        <span class="sp-icon">${action.icon}</span>
        <div class="sp-body">
            <p class="sp-text">${action.tpl(name, city, product)}</p>
            <p class="sp-time">${ago}</p>
        </div>
        <button class="sp-close" aria-label="إغلاق">✕</button>
    `;

    toast.querySelector('.sp-close').addEventListener('click', (e) => {
        e.stopPropagation();
        toast.classList.add('sp-out');
        setTimeout(() => toast.remove(), 400);
    });

    // Navigate to catalog on click
    toast.addEventListener('click', () => {
        window.location.href = '/pages/catalog.html';
    });

    container.prepend(toast);

    // Auto-dismiss after 6 seconds
    setTimeout(() => {
        if (!toast.isConnected) return;
        toast.classList.add('sp-out');
        setTimeout(() => toast.remove(), 400);
    }, 6000);
}

// ── Public API ─────────────────────────────────────────────────────────────
export function initSocialProof({
    minDelay = 4000,   // ms between each notification
    maxDelay = 10000,
    startAfter = 3000, // initial delay before first one shows
} = {}) {
    _injectCSS();
    _getContainer(); // eagerly create container

    let timeout;

    function schedule() {
        const delay = minDelay + Math.random() * (maxDelay - minDelay);
        timeout = setTimeout(() => {
            _showToast();
            schedule();
        }, delay);
    }

    setTimeout(() => {
        _showToast();  // show first one eagerly
        schedule();
    }, startAfter);

    // Return cleanup fn
    return () => clearTimeout(timeout);
}
