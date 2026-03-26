/**
 * Chatbot Panel Component — Inline Floating Chat Widget
 * File: src/components/chatbot.js
 *
 * Features:
 *  - Professional chat panel (slides in from bottom-right)
 *  - Quick replies stay visible after use (never disappear)
 *  - Contextual suggestion bubble appears near FAB based on current page
 *  - No external dependencies. Vanilla JS only.
 */

const STORE_NAME = 'نسيج';

const QUICK_REPLIES = [
    'ما هي أفضل المنتجات؟',
    'سياسة الإرجاع؟',
    'كيف أتتبع طلبي؟',
    'هل يوجد شحن مجاني؟',
];

const BOT_ANSWERS = {
    'ما هي أفضل المنتجات؟': 'تفضل بزيارة <a href="/pages/catalog.html?orderby=popularity" style="color:var(--clr-accent)">الأكثر مبيعاً</a> لاكتشاف أفضل تشكيلاتنا 🌟',
    'سياسة الإرجاع؟': 'يمكنك إرجاع أي منتج خلال <strong>30 يوماً</strong> من تاريخ الاستلام بشرط أن يكون بحالته الأصلية 📦',
    'كيف أتتبع طلبي؟': 'يمكنك تتبع طلبك من خلال <a href="/pages/order-tracking.html" style="color:var(--clr-accent)">صفحة تتبع الطلبات</a> 🚚',
    'هل يوجد شحن مجاني؟': 'نعم! الشحن مجاني عند الشراء بأكثر من <strong>1000 ج.م</strong> 🎉',
};

// Contextual suggestions based on page/action
const CONTEXT_HINTS = {
    home:    ['👋 هل تبحث عن شيء معين؟', '🔥 شاهد الأكثر مبيعاً', '💰 عروض اليوم متاحة الآن!'],
    catalog: ['🔍 تحتاج مساعدة في البحث؟', '📏 جرّب دليل المقاسات الذكي', '🎁 خصومات على المنتجات المختارة'],
    product: ['📏 مش متأكد من المقاس؟ جرّب الدليل الذكي!', '🚚 الشحن مجاني فوق 1000 ج.م', '↩️ إرجاع مجاني خلال 30 يوم'],
    default: ['👋 محتاج مساعدة؟', '🎁 اكتشف عروضنا', '💬 تواصل معنا!'],
};

const HINT_ANSWERS = {
    '👋 هل تبحث عن شيء معين؟': 'بالتأكيد! يمكنك استخدام <a href="/pages/catalog.html" style="color:var(--clr-accent)">صفحة المنتجات</a> والبحث أو الفلترة حسب النوع (رجالي/حريمي) 🛍️',
    '🔥 شاهد الأكثر مبيعاً': 'إليك <a href="/pages/catalog.html?orderby=popularity" style="color:var(--clr-accent)">المنتجات الأكثر مبيعاً</a> هذا الأسبوع! 🏆',
    '💰 عروض اليوم متاحة الآن!': 'لدينا خصومات رائعة على عدد كبير من المنتجات! تصفح <a href="/pages/catalog.html" style="color:var(--clr-accent)">الكتالوج</a> وابحث عن علامة "خصم" 🏷️',
    '🔍 تحتاج مساعدة في البحث؟': 'يمكنك البحث باسم المنتج أو النوع أو التصنيف. كمان ممكن تفلتر رجالي أو حريمي من الأزرار فوق 🎯',
    '📏 جرّب دليل المقاسات الذكي': 'دليل المقاسات الذكي يحدد مقاسك الأنسب بناءً على طولك ووزنك! ستجده في صفحة أي منتج 📐',
    '🎁 خصومات على المنتجات المختارة': 'تفقد المنتجات المميزة بعلامة "خصم" — يمكنك أيضاً ترتيب حسب السعر للعثور على أفضل الصفقات 💎',
    '📏 مش متأكد من المقاس؟ جرّب الدليل الذكي!': 'اضغط على "دليل المقاسات الذكي" أسفل خيارات المقاس وأدخل طولك ووزنك — وسنحسب المقاس الأنسب لك تلقائياً ✨',
    '🚚 الشحن مجاني فوق 1000 ج.م': 'نعم! أضف منتجات بقيمة 1000 ج.م أو أكثر واحصل على شحن مجاني لباب بيتك 🎉',
    '↩️ إرجاع مجاني خلال 30 يوم': 'نوفر سياسة إرجاع مرنة — يمكنك إرجاع أي منتج بحالته الأصلية خلال 30 يوم من الاستلام ✅',
    '👋 محتاج مساعدة؟': `مرحباً! أنا مساعد ${STORE_NAME} الذكي. كيف يمكنني مساعدتك؟ 😊`,
    '🎁 اكتشف عروضنا': 'لدينا عروض مميزة هذا الأسبوع! تصفح <a href="/pages/catalog.html?orderby=popularity" style="color:var(--clr-accent)">الأكثر مبيعاً</a> 🔥',
    '💬 تواصل معنا!': 'يمكنك مراسلتنا هنا أو التواصل عبر واتساب على الرقم <strong>01012345678</strong> 📱',
};

function _botReply(userText) {
    const known = BOT_ANSWERS[userText] ?? HINT_ANSWERS[userText];
    if (known) return known;
    return `شكراً على تواصلك! سيقوم أحد ممثلينا بالرد عليك قريباً. يمكنك أيضاً تصفح <a href="/pages/catalog.html" style="color:var(--clr-accent)">منتجاتنا</a> في انتظار ذلك 😊`;
}

function _getPageType() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('product'))  return 'product';
    if (path.includes('catalog'))  return 'catalog';
    if (path.includes('index') || path === '/' || path.endsWith('/pages/')) return 'home';
    return 'default';
}

export function mountChatbot() {
    if (document.getElementById('nasij-chatbot-root')) return;

    const HTML = `
    <div id="nasij-chatbot-root">
        <!-- Contextual suggestion bubble -->
        <div id="chat-hint-bubble" class="chat-hint-bubble" style="display:none">
            <span id="chat-hint-text"></span>
            <button id="chat-hint-close" class="chat-hint-close" aria-label="إغلاق">✕</button>
        </div>

        <!-- FAB button -->
        <button id="chat-fab" aria-label="فتح المساعد الذكي" title="المساعد الذكي">
            <img src="/assets/images/logo.jpg" alt="Logo" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">
            <span id="chat-unread" class="chat-unread" style="display:none">1</span>
        </button>

        <!-- Chat Panel -->
        <div id="chat-panel" aria-hidden="true">
            <!-- Header -->
            <div class="chat-header">
                <div class="chat-header-info">
                    <div class="chat-avatar">
                        <img src="/assets/images/logo.jpg" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">
                    </div>
                    <div>
                        <p class="chat-header-name">مساعد نسيج الذكي ✨</p>
                        <p class="chat-header-status">
                            <span class="chat-status-dot"></span>
                            متصل الآن — نرد فوراً
                        </p>
                    </div>
                </div>
                <button id="chat-close" aria-label="إغلاق">✕</button>
            </div>

            <!-- Messages -->
            <div id="chat-messages" class="chat-messages" role="log" aria-live="polite"></div>

            <!-- Quick replies -->
            <div id="chat-quick" class="chat-quick"></div>

            <!-- Input -->
            <div class="chat-input-row">
                <input id="chat-input" type="text" placeholder="اكتب رسالتك هنا..." autocomplete="off">
                <button id="chat-send" aria-label="إرسال">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                        <path d="M2 21l21-9L2 3v7l15 2-15 2z"/>
                    </svg>
                </button>
            </div>
        </div>
    </div>

    <style id="chatbot-styles">
    /* ── Root ── */
    #nasij-chatbot-root {
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        z-index: 9999;
        font-family: var(--font-ar, 'Cairo', sans-serif);
        direction: rtl;
    }

    /* ── Contextual hint bubble ── */
    .chat-hint-bubble {
        position: absolute;
        bottom: 80px;
        right: 0;
        min-width: 200px;
        max-width: 260px;
        background: var(--clr-surface, #fff);
        border: 1.5px solid color-mix(in srgb, var(--clr-accent) 40%, var(--clr-border));
        border-radius: 16px 16px 4px 16px;
        padding: .7rem 1rem;
        box-shadow: 0 8px 32px rgba(0,0,0,.15);
        font-size: .82rem;
        font-weight: 600;
        color: var(--clr-text-main);
        cursor: pointer;
        animation: hint-slide-up .5s cubic-bezier(.16,1,.3,1) both;
        transition: opacity .3s ease, transform .3s ease;
    }
    [data-theme="dark"] .chat-hint-bubble {
        background: var(--clr-surface, #171717);
        box-shadow: 0 8px 32px rgba(0,0,0,.4);
    }
    .chat-hint-bubble:hover { transform: translateY(-2px); }
    @keyframes hint-slide-up {
        from { opacity: 0; transform: translateY(12px) scale(.95); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    .chat-hint-close {
        position: absolute;
        top: .3rem; inset-inline-start: .4rem;
        background: none; border: none;
        color: var(--clr-text-muted); font-size: .7rem;
        cursor: pointer; opacity: .5;
        transition: opacity .2s;
    }
    .chat-hint-close:hover { opacity: 1; }

    /* ── FAB ── */
    #chat-fab {
        position: relative;
        width: 64px;
        height: 64px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--clr-accent, #6366f1), #4f46e5);
        border: 2px solid rgba(255,255,255,0.15);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 10px 40px rgba(99,102,241,0.35);
        transition: transform .4s cubic-bezier(.34,1.56,.64,1), box-shadow .4s ease;
        padding: 0;
        animation: fab-breathe 3s ease-in-out infinite;
    }
    @keyframes fab-breathe {
        0%,100% { box-shadow: 0 10px 40px rgba(99,102,241,0.35); }
        50%     { box-shadow: 0 10px 50px rgba(99,102,241,0.5); }
    }
    #chat-fab:hover {
        transform: scale(1.08) translateY(-4px);
        box-shadow: 0 15px 50px rgba(99,102,241,0.5);
        animation: none;
    }
    #chat-fab.open { transform: rotate(90deg) scale(0.9); opacity: 0; pointer-events: none; }

    .chat-unread {
        position: absolute;
        top: -4px;
        right: -4px;
        background: #ef4444;
        color: #fff;
        border-radius: 50%;
        width: 20px;
        height: 20px;
        font-size: 11px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: pulse-badge 1.5s ease infinite;
    }
    @keyframes pulse-badge {
        0%,100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
        50%     { transform: scale(1.15); box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
    }

    /* ── Panel ── */
    #chat-panel {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 380px;
        max-height: 580px;
        height: 80vh;
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(0,0,0,0.08);
        border-radius: 28px;
        box-shadow: 0 24px 64px rgba(0,0,0,.2), 0 8px 24px rgba(0,0,0,.1);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transform: scale(.8) translateY(40px);
        opacity: 0;
        pointer-events: none;
        transition: transform .5s cubic-bezier(.16,1,.3,1), opacity .3s ease;
        transform-origin: bottom right;
    }
    [data-theme="dark"] #chat-panel {
        background: rgba(15, 15, 15, 0.96);
        border: 1px solid rgba(255,255,255,0.08);
        box-shadow: 0 24px 64px rgba(0,0,0,.6);
    }
    #chat-panel.open {
        transform: scale(1) translateY(0);
        opacity: 1;
        pointer-events: all;
    }

    /* ── Header ── */
    .chat-header {
        background: linear-gradient(135deg, rgba(99,102,241,.08), transparent);
        border-bottom: 1px solid rgba(0,0,0,0.05);
        padding: 1.25rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
    }
    [data-theme="dark"] .chat-header { border-bottom-color: rgba(255,255,255,0.05); background: linear-gradient(135deg, rgba(99,102,241,.1), transparent); }
    .chat-header-info { display: flex; align-items: center; gap: 1rem; }
    .chat-avatar {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        box-shadow: 0 4px 12px rgba(99,102,241,0.2);
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid color-mix(in srgb, var(--clr-accent) 30%, transparent);
    }
    .chat-header-name  { color:var(--clr-text-main); font-weight:800; font-size:1.05rem; margin:0 0 .2rem; }
    .chat-header-status { color:var(--clr-text-muted); font-size:.75rem; margin:0; display:flex; align-items:center; gap:.4rem; font-weight: 500;}
    .chat-status-dot {
        width: 8px; height: 8px;
        border-radius: 50%;
        background: #10b981;
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
    }
    #chat-close {
        background: rgba(0,0,0,.04);
        border: none;
        color: var(--clr-text-muted);
        width: 32px; height: 32px;
        border-radius: 50%;
        cursor: pointer;
        font-size: .95rem;
        display: flex; align-items: center; justify-content: center;
        transition: background .2s, color .2s, transform .2s;
    }
    [data-theme="dark"] #chat-close { background: rgba(255,255,255,.08); }
    #chat-close:hover { background: rgba(0,0,0,.1); color: var(--clr-text-main); transform: rotate(90deg); }
    [data-theme="dark"] #chat-close:hover { background: rgba(255,255,255,.15); }

    /* ── Messages ── */
    .chat-messages {
        flex: 1;
        overflow-y: auto;
        padding: 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        scroll-behavior: smooth;
    }
    .chat-messages::-webkit-scrollbar { width: 4px; }
    .chat-messages::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 4px; }
    [data-theme="dark"] .chat-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); }

    .chat-bubble {
        max-width: 85%;
        padding: .8rem 1rem;
        border-radius: 20px;
        font-size: .9rem;
        font-weight: 500;
        line-height: 1.6;
        animation: bubble-in .4s cubic-bezier(.16,1,.3,1) both;
        box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    }
    @keyframes bubble-in {
        from { opacity:0; transform: translateY(12px) scale(.95); }
        to   { opacity:1; transform: none; }
    }
    .chat-bubble.bot {
        background: rgba(240, 240, 240, 0.8);
        color: #111;
        border-end-start-radius: 4px;
        align-self: flex-start;
    }
    [data-theme="dark"] .chat-bubble.bot { background: rgba(30, 30, 30, 0.8); color: #ededed; }

    .chat-bubble.user {
        background: var(--clr-accent, #6366f1);
        color: #fff;
        border-end-end-radius: 4px;
        align-self: flex-end;
        text-align: start;
    }
    .chat-time {
        font-size: .65rem;
        color: var(--clr-text-muted, #737373);
        text-align: center;
        margin-block: .25rem;
        font-weight: 600;
    }

    /* Typing indicator */
    .chat-typing {
        display: flex; gap: 5px; align-items: center;
        padding: 1rem 1.2rem;
        background: rgba(240, 240, 240, 0.8);
        border-radius: 20px 20px 20px 4px;
        align-self: flex-start;
        max-width: 80px;
    }
    [data-theme="dark"] .chat-typing { background: rgba(30, 30, 30, 0.8); }
    .chat-typing span {
        width: 8px; height: 8px;
        border-radius: 50%;
        background: var(--clr-text-muted, #999);
        animation: typing-dot 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) infinite;
    }
    .chat-typing span:nth-child(2) { animation-delay:.2s; }
    .chat-typing span:nth-child(3) { animation-delay:.4s; }
    @keyframes typing-dot {
        0%,80%,100% { transform: scale(0.6); opacity:.4; }
        40%         { transform: scale(1.1); opacity:1; }
    }

    /* ── Quick replies ── */
    .chat-quick {
        display: flex;
        flex-wrap: wrap;
        gap: .5rem;
        padding: .75rem 1.25rem;
        border-top: 1px solid rgba(0,0,0,0.05);
        flex-shrink: 0;
    }
    [data-theme="dark"] .chat-quick { border-top-color: rgba(255,255,255,0.05); }
    .chat-quick-btn {
        background: transparent;
        border: 1px solid var(--clr-border);
        border-radius: 999px;
        padding: .4rem .9rem;
        font-size: .8rem;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        color: var(--clr-text-main);
        transition: all .2s ease;
        white-space: nowrap;
    }
    .chat-quick-btn:hover {
        background: var(--clr-accent);
        border-color: var(--clr-accent);
        color: #fff;
        transform: translateY(-2px);
        box-shadow: 0 4px 12px var(--accent-glow, rgba(99,102,241,.3));
    }
    .chat-quick-btn.used {
        opacity: .55;
        border-style: dashed;
    }

    /* ── Input row ── */
    .chat-input-row {
        display: flex;
        align-items: center;
        gap: .75rem;
        padding: 1rem 1.25rem;
        border-top: 1px solid rgba(0,0,0,0.05);
        flex-shrink: 0;
        background: transparent;
    }
    [data-theme="dark"] .chat-input-row { border-top-color: rgba(255,255,255,0.05); }
    #chat-input {
        flex: 1;
        border: none;
        border-radius: 999px;
        padding: .75rem 1.25rem;
        font-family: inherit;
        font-size: .9rem;
        background: rgba(0,0,0,0.04);
        color: var(--clr-text-main);
        outline: none;
        transition: box-shadow .2s;
    }
    [data-theme="dark"] #chat-input { background: rgba(255,255,255,0.06); }
    #chat-input:focus { box-shadow: 0 0 0 2px var(--clr-accent, #6366f1); }

    #chat-send {
        width: 44px; height: 44px;
        border-radius: 50%;
        background: var(--clr-accent, #6366f1);
        border: none;
        cursor: pointer;
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: transform .2s ease, box-shadow .2s ease;
    }
    #chat-send:hover {
        transform: scale(1.08) rotate(-15deg);
        box-shadow: 0 6px 16px rgba(99,102,241,.3);
    }

    @media(max-width: 400px) {
        #nasij-chatbot-root { bottom: 1rem; right: 1rem; }
        #chat-panel { width: calc(100vw - 2rem); height: calc(100vh - 120px); max-height: none; bottom: 80px; }
        .chat-hint-bubble { max-width: calc(100vw - 100px); }
    }
    </style>`;

    document.body.insertAdjacentHTML('beforeend', HTML);
    _bindChatbot();
}

function _bindChatbot() {
    const fab      = document.getElementById('chat-fab');
    const panel    = document.getElementById('chat-panel');
    const closeBtn = document.getElementById('chat-close');
    const messages = document.getElementById('chat-messages');
    const quickEl  = document.getElementById('chat-quick');
    const input    = document.getElementById('chat-input');
    const sendBtn  = document.getElementById('chat-send');
    const unread   = document.getElementById('chat-unread');
    const hintBubble = document.getElementById('chat-hint-bubble');
    const hintText   = document.getElementById('chat-hint-text');
    const hintClose  = document.getElementById('chat-hint-close');

    // Track used quick replies (but keep them visible)
    const usedReplies = new Set();

    // Initial greeting after 800ms
    setTimeout(() => {
        _addBubble(messages, 'bot', `مرحباً بك في <strong>${STORE_NAME}</strong> 👋<br>كيف يمكنني مساعدتك اليوم؟`);
        _renderQuickReplies(quickEl, messages, usedReplies);
    }, 800);

    // Toggle panel
    const _toggle = () => {
        const isOpen = panel.classList.toggle('open');
        panel.setAttribute('aria-hidden', String(!isOpen));
        fab.classList.toggle('open', isOpen);
        if (isOpen) {
            if (unread) unread.style.display = 'none';
            if (hintBubble) hintBubble.style.display = 'none';
            input.focus();
            _scrollToBottom(messages);
        }
    };

    fab.addEventListener('click', _toggle);
    closeBtn.addEventListener('click', _toggle);

    // Send message
    const _send = () => {
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        _addBubble(messages, 'user', text);
        _showTyping(messages, () => {
            _addBubble(messages, 'bot', _botReply(text));
            _renderQuickReplies(quickEl, messages, usedReplies);
        });
    };

    sendBtn.addEventListener('click', _send);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') _send(); });

    // Show unread badge after delay
    setTimeout(() => {
        if (!panel.classList.contains('open') && unread) {
            unread.style.display = 'flex';
        }
    }, 3000);

    // ── Contextual hint system ──────────────────────────────────────────────
    let hintInterval = null;
    let currentHintIdx = 0;
    let hintHidden = false;

    function _showContextHint() {
        if (panel.classList.contains('open') || hintHidden) return;

        const pageType = _getPageType();
        const hints = CONTEXT_HINTS[pageType] ?? CONTEXT_HINTS.default;
        const hint = hints[currentHintIdx % hints.length];
        currentHintIdx++;

        if (hintText) hintText.textContent = hint;
        if (hintBubble) {
            hintBubble.style.display = 'block';
            // Reset animation
            hintBubble.style.animation = 'none';
            void hintBubble.offsetHeight;
            hintBubble.style.animation = '';
        }

        // Auto-hide after 6s
        setTimeout(() => {
            if (hintBubble && !hintHidden) hintBubble.style.display = 'none';
        }, 6000);
    }

    // Click hint → open chat and send hint as message
    if (hintBubble) {
        hintBubble.addEventListener('click', (e) => {
            if (e.target === hintClose || e.target.closest('.chat-hint-close')) return;
            const hintMsg = hintText?.textContent;
            if (!hintMsg) return;
            hintBubble.style.display = 'none';

            // Open panel
            if (!panel.classList.contains('open')) _toggle();

            // Send as user message
            setTimeout(() => {
                _addBubble(messages, 'user', hintMsg);
                _showTyping(messages, () => {
                    _addBubble(messages, 'bot', _botReply(hintMsg));
                    _renderQuickReplies(quickEl, messages, usedReplies);
                });
            }, 300);
        });
    }

    if (hintClose) {
        hintClose.addEventListener('click', (e) => {
            e.stopPropagation();
            hintHidden = true;
            if (hintBubble) hintBubble.style.display = 'none';
            if (hintInterval) clearInterval(hintInterval);
        });
    }

    // Show first hint after 5s, then every 25s
    setTimeout(() => _showContextHint(), 5000);
    hintInterval = setInterval(() => _showContextHint(), 25000);
}

function _addBubble(container, who, html) {
    const now = new Date();
    const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    const div = document.createElement('div');
    div.className = `chat-bubble ${who}`;
    div.innerHTML = html;
    container.appendChild(div);
    const timeEl = document.createElement('p');
    timeEl.className = 'chat-time';
    timeEl.textContent = time;
    container.appendChild(timeEl);
    _scrollToBottom(container);
}

function _showTyping(container, cb, delay = 1200) {
    const dots = document.createElement('div');
    dots.className = 'chat-typing';
    dots.innerHTML = '<span></span><span></span><span></span>';
    container.appendChild(dots);
    _scrollToBottom(container);
    setTimeout(() => {
        dots.remove();
        cb();
    }, delay);
}

function _renderQuickReplies(container, messages, usedReplies) {
    container.innerHTML = '';
    QUICK_REPLIES.forEach(text => {
        const btn = document.createElement('button');
        btn.className = 'chat-quick-btn' + (usedReplies.has(text) ? ' used' : '');
        btn.textContent = text;
        btn.addEventListener('click', () => {
            usedReplies.add(text);
            // Mark as used visually but keep it
            container.querySelectorAll('.chat-quick-btn').forEach(b => {
                if (b.textContent === text) b.classList.add('used');
            });
            _addBubble(messages, 'user', text);
            _showTyping(messages, () => {
                _addBubble(messages, 'bot', _botReply(text));
            });
        });
        container.appendChild(btn);
    });
}

function _scrollToBottom(el) {
    requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
}
