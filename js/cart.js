/**
 * Cart Module
 * Manages LocalStorage Cart State and Abandoned Cart logic
 */

const CART_KEY = 'anq_store_cart';
const LAST_ACTIVITY_KEY = 'anq_last_activity';

// Retrieve cart from LocalStorage
export function getCart() {
    try {
        const cartStr = localStorage.getItem(CART_KEY);
        return cartStr ? JSON.parse(cartStr) : [];
    } catch (e) {
        console.error('Error parsing cart data', e);
        return [];
    }
}

// Add item to cart
export function addToCart(product) {
    const cart = getCart();
    
    // Check if item with same ID AND Size already exists
    const existingIndex = cart.findIndex(item => item.id === product.id && item.size === product.size);
    
    if (existingIndex > -1) {
        cart[existingIndex].quantity += product.quantity;
    } else {
        cart.push(product);
    }
    
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    
    // Update UI Badge
    updateCartCountUI();
    
    // Show Toast
    showToast('تمت الإضافة للسلة بنجاح!', 'success');
}

// Update quantity of specific item index
export function updateQuantity(index, quantity) {
    const cart = getCart();
    if(cart[index]) {
        cart[index].quantity = parseInt(quantity);
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        updateCartCountUI();
        
        // Re-render cart if on cart page
        if(window.location.pathname.includes('/cart')) {
            window.location.reload(); // Simple refresh for SPA (or trigger re-render event)
        }
    }
}

// Remove item from cart
export function removeFromCart(index) {
    const cart = getCart();
    cart.splice(index, 1);
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartCountUI();
    
    if(window.location.pathname.includes('/cart')) {
        window.location.reload();
    }
}

// Clear cart completely
export function clearCart() {
    localStorage.removeItem(CART_KEY);
    updateCartCountUI();
}

// Initialize Global Cart Count Badge
export function initCartCount() {
    updateCartCountUI();
    setupAbandonedCartRecovery();
}

function updateCartCountUI() {
    const cart = getCart();
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    const badge = document.getElementById('header-cart-count');
    
    if (badge) {
        badge.innerText = count;
        if (count > 0) {
            badge.style.display = 'block';
            badge.style.animation = 'none';
            badge.offsetHeight; // trigger reflow
            badge.style.animation = 'pop 0.3s ease-out forwards';
        } else {
            badge.style.display = 'none';
        }
    }
}

/**
 * Toast Notification Utility
 */
export function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `slide-up-toast`;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background-color: ${type === 'success' ? 'var(--clr-success)' : 'var(--clr-accent)'};
        color: white;
        padding: var(--space-3) var(--space-6);
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-lg);
        z-index: 1000;
        font-weight: bold;
    `;
    toast.innerHTML = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideDownToast 0.4s ease forwards';
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

/**
 * Abandoned Cart Recovery (Exit Intent)
 */
function setupAbandonedCartRecovery() {
    // Only set up if we have items in cart and haven't shown popup in this session
    if(sessionStorage.getItem('abandoned_popup_shown')) return;

    document.addEventListener('mouseleave', (e) => {
        const cart = getCart();
        // If cursor leaves top of window (Y < 10) and cart has items
        if(e.clientY < 10 && cart.length > 0 && !sessionStorage.getItem('abandoned_popup_shown')) {
            showAbandonedCartPopup();
            sessionStorage.setItem('abandoned_popup_shown', 'true');
        }
    });

    // Also track inactivity internally
    const resetTimer = () => localStorage.setItem(LAST_ACTIVITY_KEY, Date.now());
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('click', resetTimer);
    window.addEventListener('scroll', resetTimer);

    // Check every minute if idle for > 15 mins with items in cart
    setInterval(() => {
        const lastActivity = parseInt(localStorage.getItem(LAST_ACTIVITY_KEY)) || Date.now();
        const now = Date.now();
        const diffMinutes = (now - lastActivity) / 1000 / 60;
        
        if(diffMinutes > 15 && getCart().length > 0 && !sessionStorage.getItem('abandoned_popup_shown')) {
            showAbandonedCartPopup();
            sessionStorage.setItem('abandoned_popup_shown', 'true');
        }
    }, 60000);
}

function showAbandonedCartPopup() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay animation-fade-in';
    overlay.style.zIndex = '2000';
    
    overlay.innerHTML = `
        <div class="modal-content" style="text-align:center;">
            <div style="font-size:3rem; margin-bottom:var(--space-2);">🎁</div>
            <h2 style="margin-bottom:var(--space-2);">هل نسيت شيئاً؟</h2>
            <p style="color:var(--clr-text-muted); margin-bottom:var(--space-6);">سلة مشترياتك في انتظارك. استكمل طلبك الآن واحصل على توصيل مجاني مباشر!</p>
            <div style="display:flex; gap:var(--space-4);">
                <a href="/cart" data-link class="btn btn-primary" style="flex:1;" onclick="this.closest('.modal-overlay').remove()">الذهاب للسلة</a>
                <button class="btn btn-ghost" onclick="this.closest('.modal-overlay').remove()">لاحقاً</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
}
