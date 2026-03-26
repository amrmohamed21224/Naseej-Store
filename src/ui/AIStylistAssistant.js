/**
 * Floating AI Stylist Assistant
 * File: src/ui/AIStylistAssistant.js
 *
 * A premium glassmorphism chat bubble that:
 *  - Floats persistently on all pages
 *  - Provides context-aware style suggestions from the global store
 *  - Connects to the Style Quiz and Outfit Stylist features
 *  - Has a full animated open/close lifecycle
 *  - All styles are self-contained (injected once to <head>)
 */

import { appStore }         from '../core/AppState.js';
import { idle }             from '../utils/performance.js';

// ─────────────────────────────────────────────────────────────────────────────
// Pre-scripted responses — replaced by real AI backend when available
// ─────────────────────────────────────────────────────────────────────────────
const QUICK_REPLIES = [
    { id: 'outfit',  label: '👗 أقترح لي طقماً', intent: 'outfit'  },
    { id: 'size',    label: '📏 ساعدني في المقاس', intent: 'size'   },
    { id: 'sale',    label: '🔥 إيه العروض دلوقتي', intent: 'sale'  },
    { id: 'style',   label: '✨ اعمل لي اختبار أسلوب', intent: 'quiz' },
];

const RESPONSES = {
    outfit: [
        'بناءً على تفضيلاتك، أقترح عليك: جينز داكن + قميص أبيض + حذاء بيج = لوك كلاسيك مثالي! 🎯',
        'عندك ذوق أنيق! جرب الكولورز الـ Earth Tones مع الـ Neutral للحصول على إطلالة متناسقة.',
    ],
    size: [
        'عشان أوصيلك بالمقاس الصح، قولي طولك ووزنك وأنا هاعمل الباقي! 💪',
        'المقاسات بتختلف من برند للتاني. أنا ممكن أحسبلك المقاس الأنسب بدقة— بس محتاج قياساتك.',
    ],
    sale: [
        '🔥 دلوقتي عندنا خصومات لحد 50% على أقسام الجينز والقمصان. أوصيلك بأكتر المنتجات مبيعاً؟',
        '✨ في عروض خاصة على الشنط والأحذية الأسبوع ده! تحب أشوفلك؟',
    ],
    quiz: [
        'تمام! عايزني أعمل اختبار قصير عشان أعرف أسلوبك وأقدر أرشحلك المنتجات الأنسب؟ 🎨',
    ],
    default: [
        'أهلاً! أنا مستشارك الشخصي للأزياء. قولي عايز إيه وهساعدك تلاقي اللوك المثالي! 👗',
        'عندي حاجة؟ أنا هنا! قدر أساعدك في المقاسات، الأطقم، أو تنسيق الألوان.',
    ],
};

// ─────────────────────────────────────────────────────────────────────────────
// CSS injected once on first init (avoids separate file import requirement)
// ─────────────────────────────────────────────────────────────────────────────
const CSS = `
.ai-stylist-fab {
    position: fixed;
    inset-inline-end: 1.5rem;
    bottom: 1.5rem;
    z-index: 500;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: .75rem;
    pointer-events: none;
}

/* Trigger button */
.ai-fab-btn {
    pointer-events: all;
    width: 58px;
    height: 58px;
    border-radius: 50%;
    border: none;
    background: linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899);
    color: #fff;
    font-size: 1.5rem;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(99,102,241,.45);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 350ms cubic-bezier(.34,1.56,.64,1), box-shadow .25s ease;
    position: relative;
}
.ai-fab-btn:hover { transform: scale(1.12); box-shadow: 0 12px 32px rgba(99,102,241,.55); }
.ai-fab-btn.open  { transform: rotate(45deg); }

/* Pulsing ring when closed */
.ai-fab-btn::before {
    content: '';
    position: absolute;
    inset: -5px;
    border-radius: 50%;
    border: 2px solid rgba(99,102,241,.4);
    animation: fab-ring 2.2s ease-in-out infinite;
}
.ai-fab-btn.open::before { display: none; }
@keyframes fab-ring {
    0%,100% { transform: scale(1);    opacity: .6; }
    50%      { transform: scale(1.22); opacity: 0;  }
}

/* Chat panel */
.ai-chat-panel {
    pointer-events: all;
    width: min(360px, 92vw);
    background: rgba(255,255,255,.85);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(255,255,255,.5);
    border-radius: 20px;
    box-shadow: 0 20px 60px rgba(0,0,0,.15), 0 4px 12px rgba(0,0,0,.08);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    max-height: 520px;
    transform-origin: bottom right;
    transform: scale(.88) translateY(12px);
    opacity: 0;
    pointer-events: none;
    transition: transform .35s cubic-bezier(.34,1.56,.64,1), opacity .25s ease;
}
[data-theme="dark"] .ai-chat-panel {
    background: rgba(24,24,27,.88);
    border-color: rgba(63,63,70,.6);
    box-shadow: 0 20px 60px rgba(0,0,0,.5);
}
.ai-chat-panel.open {
    transform: scale(1) translateY(0);
    opacity: 1;
    pointer-events: all;
}

/* Panel header */
.ai-chat-header {
    padding: .9rem 1.1rem;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    display: flex;
    align-items: center;
    gap: .6rem;
}
.ai-avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(255,255,255,.2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.1rem;
    flex-shrink: 0;
}
.ai-chat-header-info { flex: 1; }
.ai-chat-title {
    font-size: .85rem;
    font-weight: 700;
    color: #fff;
    line-height: 1.2;
}
.ai-chat-subtitle {
    font-size: .7rem;
    color: rgba(255,255,255,.75);
}
.ai-status-dot {
    width: 8px;
    height: 8px;
    background: #4ade80;
    border-radius: 50%;
    animation: blink 1.8s ease-in-out infinite;
}
@keyframes blink { 0%,100%{ opacity:1 } 50%{ opacity:.3 } }

/* Messages area */
.ai-messages {
    flex: 1;
    overflow-y: auto;
    padding: .9rem;
    display: flex;
    flex-direction: column;
    gap: .6rem;
    scrollbar-width: thin;
}

.ai-msg {
    max-width: 85%;
    padding: .55rem .8rem;
    border-radius: 14px;
    font-size: .82rem;
    line-height: 1.5;
    animation: msg-pop .25s cubic-bezier(.34,1.56,.64,1);
}
@keyframes msg-pop {
    from { transform: scale(.85) translateY(4px); opacity: 0; }
    to   { transform: scale(1)   translateY(0);   opacity: 1; }
}

.ai-msg.bot {
    background: rgba(99,102,241,.1);
    color: var(--clr-text-main, #171717);
    border-end-start-radius: 4px;
    align-self: flex-start;
}
[data-theme="dark"] .ai-msg.bot { background: rgba(129,140,248,.15); }

.ai-msg.user {
    background: linear-gradient(135deg,#6366f1,#8b5cf6);
    color: #fff;
    border-end-end-radius: 4px;
    align-self: flex-end;
}

/* Typing indicator */
.ai-typing {
    display: flex;
    gap: 4px;
    padding: .5rem .8rem;
    align-self: flex-start;
}
.ai-typing span {
    width: 6px;
    height: 6px;
    background: var(--clr-text-muted, #737373);
    border-radius: 50%;
    animation: typing-bounce .9s ease-in-out infinite;
}
.ai-typing span:nth-child(2) { animation-delay: .15s; }
.ai-typing span:nth-child(3) { animation-delay: .30s; }
@keyframes typing-bounce {
    0%,60%,100% { transform: translateY(0);    }
    30%          { transform: translateY(-6px); }
}

/* Quick replies */
.ai-quick-replies {
    padding: .6rem .9rem;
    display: flex;
    gap: .4rem;
    flex-wrap: wrap;
    border-top: 1px solid rgba(0,0,0,.06);
}
[data-theme="dark"] .ai-quick-replies { border-color: rgba(255,255,255,.06); }

.ai-quick-btn {
    background: var(--clr-surface, #fff);
    border: 1px solid rgba(99,102,241,.3);
    color: #6366f1;
    font-size: .72rem;
    font-weight: 600;
    padding: .35rem .7rem;
    border-radius: 999px;
    cursor: pointer;
    font-family: inherit;
    transition: background .15s ease, transform .2s cubic-bezier(.34,1.56,.64,1), color .15s ease;
}
.ai-quick-btn:hover {
    background: #6366f1;
    color: #fff;
    transform: scale(1.05);
}
.ai-quick-btn:active { transform: scale(.97); }

/* Input row */
.ai-input-row {
    display: flex;
    gap: .4rem;
    padding: .6rem .9rem;
    border-top: 1px solid rgba(0,0,0,.06);
}
[data-theme="dark"] .ai-input-row { border-color: rgba(255,255,255,.06); }

.ai-text-input {
    flex: 1;
    border: 1.5px solid rgba(99,102,241,.3);
    border-radius: 999px;
    padding: .4rem .85rem;
    font-size: .8rem;
    font-family: inherit;
    background: transparent;
    color: inherit;
    outline: none;
    transition: border-color .15s;
    width: auto;
}
.ai-text-input:focus { border-color: #6366f1; }

.ai-send-btn {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: linear-gradient(135deg,#6366f1,#8b5cf6);
    border: none;
    color: #fff;
    font-size: .95rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: transform .2s cubic-bezier(.34,1.56,.64,1);
}
.ai-send-btn:hover  { transform: scale(1.12); }
.ai-send-btn:active { transform: scale(.93);  }
`;

export default class AIStylistAssistant {

    constructor() {
        this._isOpen   = false;
        this._panelEl  = null;
        this._msgsEl   = null;
        this._inputEl  = null;
        this._fabBtn   = null;
        this._mounted  = false;
    }

    mount() {
        if (this._mounted) return;
        this._mounted = true;

        // Inject CSS once
        if (!document.getElementById('ai-stylist-css')) {
            const style = document.createElement('style');
            style.id        = 'ai-stylist-css';
            style.textContent = CSS;
            document.head.appendChild(style);
        }

        // Build DOM
        const root = document.createElement('div');
        root.className = 'ai-stylist-fab';

        this._panelEl = this._buildPanel();
        this._fabBtn  = this._buildFabBtn();

        root.appendChild(this._panelEl);
        root.appendChild(this._fabBtn);
        document.body.appendChild(root);

        // Welcome message after a short delay
        idle(() => {
            const profile  = appStore.state.styleProfile;
            const greeting = profile?.preferredStyles?.length
                ? `أهلاً! بما إنك بتفضل الستايل الـ ${profile.preferredStyles[0]}، بقدر أرشحلك منتجات خصيصاً. 👗`
                : RESPONSES.default[0];
            this._addBotMsg(greeting);
        }, 1500);
    }

    // ─────────────────────────────────────────────────────────────────────
    toggle() {
        this._isOpen = !this._isOpen;
        this._panelEl.classList.toggle('open', this._isOpen);
        this._fabBtn.classList.toggle('open', this._isOpen);
        if (this._isOpen) this._msgsEl.scrollTop = this._msgsEl.scrollHeight;
    }

    // ─────────────────────────────────────────────────────────────────────
    _buildPanel() {
        const panel = document.createElement('div');
        panel.className = 'ai-chat-panel';

        // Header
        const header = document.createElement('div');
        header.className = 'ai-chat-header';
        header.innerHTML = `
            <div class="ai-avatar">🤖</div>
            <div class="ai-chat-header-info">
                <div class="ai-chat-title">مستشار الأزياء الذكي</div>
                <div class="ai-chat-subtitle">متاح 24/7 لمساعدتك</div>
            </div>
            <div class="ai-status-dot"></div>
        `;

        // Messages
        this._msgsEl = document.createElement('div');
        this._msgsEl.className = 'ai-messages';

        // Quick replies
        const quickReplies = document.createElement('div');
        quickReplies.className = 'ai-quick-replies';
        QUICK_REPLIES.forEach(qr => {
            const btn = document.createElement('button');
            btn.className   = 'ai-quick-btn';
            btn.textContent = qr.label;
            btn.addEventListener('click', () => this._handleIntent(qr.intent, qr.label));
            quickReplies.appendChild(btn);
        });

        // Input row
        const inputRow = document.createElement('div');
        inputRow.className = 'ai-input-row';
        this._inputEl = document.createElement('input');
        this._inputEl.type        = 'text';
        this._inputEl.placeholder = 'اكتب رسالتك هنا...';
        this._inputEl.className   = 'ai-text-input';
        this._inputEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && this._inputEl.value.trim()) {
                this._handleUserMessage(this._inputEl.value.trim());
                this._inputEl.value = '';
            }
        });

        const sendBtn = document.createElement('button');
        sendBtn.className   = 'ai-send-btn';
        sendBtn.innerHTML   = '➤';
        sendBtn.addEventListener('click', () => {
            if (this._inputEl.value.trim()) {
                this._handleUserMessage(this._inputEl.value.trim());
                this._inputEl.value = '';
            }
        });

        inputRow.appendChild(this._inputEl);
        inputRow.appendChild(sendBtn);

        panel.appendChild(header);
        panel.appendChild(this._msgsEl);
        panel.appendChild(quickReplies);
        panel.appendChild(inputRow);
        return panel;
    }

    _buildFabBtn() {
        const btn = document.createElement('button');
        btn.className   = 'ai-fab-btn';
        btn.innerHTML   = '✨';
        btn.setAttribute('aria-label', 'مستشار الأزياء الذكي');
        btn.addEventListener('click', () => this.toggle());
        return btn;
    }

    // ─────────────────────────────────────────────────────────────────────
    _handleIntent(intent, label) {
        this._addUserMsg(label);
        this._showTyping().then(() => {
            const pool = RESPONSES[intent] ?? RESPONSES.default;
            const reply = pool[Math.floor(Math.random() * pool.length)];
            this._addBotMsg(reply);
        });
    }

    _handleUserMessage(text) {
        this._addUserMsg(text);
        this._showTyping().then(() => {
            // Simple keyword routing
            const lower = text.toLowerCase();
            let intent = 'default';
            if (lower.includes('طقم') || lower.includes('تنسيق'))  intent = 'outfit';
            else if (lower.includes('مقاس') || lower.includes('سايز')) intent = 'size';
            else if (lower.includes('عرض') || lower.includes('خصم'))   intent = 'sale';
            else if (lower.includes('اختبار') || lower.includes('أسلوب')) intent = 'quiz';

            const pool  = RESPONSES[intent] ?? RESPONSES.default;
            const reply = pool[Math.floor(Math.random() * pool.length)];
            this._addBotMsg(reply);
        });
    }

    _addBotMsg(text) {
        const msg = document.createElement('div');
        msg.className   = 'ai-msg bot';
        msg.textContent = text;
        this._msgsEl.appendChild(msg);
        this._msgsEl.scrollTop = this._msgsEl.scrollHeight;
    }

    _addUserMsg(text) {
        const msg = document.createElement('div');
        msg.className   = 'ai-msg user';
        msg.textContent = text;
        this._msgsEl.appendChild(msg);
        this._msgsEl.scrollTop = this._msgsEl.scrollHeight;
    }

    /** Shows typing dots for a realistic delay, returns a Promise */
    _showTyping() {
        const typing = document.createElement('div');
        typing.className = 'ai-typing';
        typing.innerHTML = '<span></span><span></span><span></span>';
        this._msgsEl.appendChild(typing);
        this._msgsEl.scrollTop = this._msgsEl.scrollHeight;

        return new Promise(resolve => {
            setTimeout(() => {
                typing.remove();
                resolve();
            }, 900 + Math.random() * 500);
        });
    }
}

// Singleton
export const aiStylist = new AIStylistAssistant();
