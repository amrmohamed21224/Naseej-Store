export default function ChatbotWidget() {
    return `
        <div id="chatbot-widget-btn" class="chatbot-floating-btn" role="button" aria-label="مساعدك الشخصي" title="تحدث معي لاختيار مقاسك أو تنسيق ملابسك">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
            </svg>
            <span class="pulse-dot" style="position: absolute; top: -2px; right: -2px;"></span>
        </div>
        
        <!-- Chatbot iframe container (Hidden by default) -->
        <div id="chatbot-frame-container" class="chatbot-frame-container">
            <div class="chatbot-header">
                <div>
                    <h4 style="margin:0; font-size:var(--text-md);">مساعد ستور أنيق</h4>
                    <span style="font-size:var(--text-xs); color:var(--clr-success);">متصل الآن</span>
                </div>
                <button id="close-chatbot-btn" class="icon-btn" style="color:white;">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:20px;height:20px;">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            <iframe src="/chatbot/chatbot.html" id="chatbot-iframe" title="مساعد الذكاء الاصطناعي"></iframe>
        </div>
    `;
}

// Global script to initialize chatbot widget behaviors
export function initChatbotWidget() {
    setTimeout(() => {
        const btn = document.getElementById('chatbot-widget-btn');
        const container = document.getElementById('chatbot-frame-container');
        const closeBtn = document.getElementById('close-chatbot-btn');

        if(btn && container) {
            btn.addEventListener('click', () => {
                container.classList.toggle('active');
                if (container.classList.contains('active')) {
                    btn.classList.add('hidden-btn');
                }
            });
        }

        if(closeBtn) {
            closeBtn.addEventListener('click', () => {
                container.classList.remove('active');
                if(btn) btn.classList.remove('hidden-btn');
            });
        }
    }, 500); // slight delay to ensure injection
}
