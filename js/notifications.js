/**
 * Social Proof & Notifications Logic
 */
import CONFIG from './config.js';

// Random Arabic Names to generate realistic feel
const FIRST_NAMES_M = ['أحمد', 'محمد', 'محمود', 'مصطفى', 'ياسين', 'عمر', 'علي'];
const FIRST_NAMES_F = ['سارة', 'نور', 'ياسمين', 'ريم', 'فاطمة', 'دينا', 'مريم'];
const CITIES = ['من القاهرة', 'من الإسكندرية', 'من الجيزة', 'من المنصورة', 'من طنطا', ''];
const ACTIONS = ['قام بشراء', 'أضاف للسلة', 'يتصفح الآن', 'قيم'];

function getRandomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

export function initSocialProof() {
    // Only initialize on certain pages to avoid spamming
    // Ensure container exists
    setTimeout(showNotification, 5000); // Initial delay
    
    // Setup interval loop
    setInterval(showNotification, CONFIG.SOCIAL_PROOF_INTERVAL_MS);
}

function showNotification() {
    // Randomize gender based on 50/50
    const isMale = Math.random() > 0.5;
    const name = getRandomItem(isMale ? FIRST_NAMES_M : FIRST_NAMES_F);
    const city = getRandomItem(CITIES);
    const action = isMale ? getRandomItem(ACTIONS) : getRandomItem(ACTIONS).replace('قام', 'قامت').replace('أضاف', 'أضافت').replace('يتصفح', 'تتصفح').replace('قيم', 'قيمت');
    
    // Random Mock Image - Could link to real recent woo commerce products
    const imgId = Math.floor(Math.random() * 50) + 1;
    const imgSrc = `https://picsum.photos/id/${imgId + 100}/60/60`; // Mock placeholder
    const productNames = ['تيشيرت قطن صيفي', 'بنطلون جينز كلاسيك', 'حذاء رياضي', 'جاكيت جلد', 'فستان سهرة أنيق'];
    
    const container = document.getElementById('social-proof-container');
    if(!container) return; // if absent on this page

    const notif = document.createElement('div');
    notif.className = 'slide-up-toast';
    notif.style.cssText = `
        display: flex;
        gap: var(--space-4);
        background: var(--clr-surface);
        padding: var(--space-3);
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-lg);
        margin-top: var(--space-4);
        border: 1px solid var(--clr-border);
        align-items: center;
        max-width: 300px;
        pointer-events: auto;
    `;
    
    notif.innerHTML = `
        <img src="${imgSrc}" style="width:50px; height:50px; border-radius:var(--radius-sm); object-fit:cover;">
        <div>
            <div style="font-weight:bold; font-size:var(--text-sm); margin-bottom:2px;">
                ${name} ${city} 
                <span style="color:var(--clr-accent-light); font-weight:normal;">${action}</span>
            </div>
            <div style="color:var(--clr-text-main); font-size:var(--text-xs); font-weight:bold;">${getRandomItem(productNames)}</div>
            <div style="color:var(--clr-text-muted); font-size:10px; margin-top:4px;">منذ ${Math.floor(Math.random() * 59) + 1} دقيقة</div>
        </div>
        <button class="close-notif icon-btn" style="align-self:flex-start; margin-right:auto; padding:0; height:16px;">&times;</button>
    `;

    container.appendChild(notif);

    // Close logic
    notif.querySelector('.close-notif').addEventListener('click', () => {
        notif.style.animation = 'slideDownToast 0.3s forwards';
        setTimeout(() => notif.remove(), 300);
    });

    // Auto remove
    setTimeout(() => {
        if(document.body.contains(notif)) {
            notif.style.animation = 'slideDownToast 0.5s forwards';
            setTimeout(() => notif.remove(), 500);
        }
    }, 8000);
}
