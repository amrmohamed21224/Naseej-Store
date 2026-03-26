/**
 * Wishlist Module
 * Manages LocalStorage Wishlist and Price Drop Logic Mock
 */
import { showToast } from './cart.js';

const WISHLIST_KEY = 'anq_store_wishlist';

// Get as array of Product IDs
export function getWishlist() {
    try {
        const data = localStorage.getItem(WISHLIST_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

export function addToWishlist(productId) {
    const list = getWishlist();
    const id = productId.toString();
    
    if (!list.includes(id)) {
        list.push(id);
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
        updateWishlistCountUI();
        showToast('تمت الإضافة للمفضلة!', 'success');
        
        // Setup price drop simulation (Mock)
        setupPriceDropSimulation(id);
    } else {
        showToast('المنتج موجود بالفعل في المفضلة');
    }
}

export function removeFromWishlist(productId) {
    let list = getWishlist();
    list = list.filter(id => id !== productId.toString());
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
    updateWishlistCountUI();
}

export function initWishlistBadge() {
    updateWishlistCountUI();
}

function updateWishlistCountUI() {
    const list = getWishlist();
    const badge = document.getElementById('header-wishlist-count');
    if (badge) {
        badge.innerText = list.length;
        if (list.length > 0) {
            badge.style.display = 'block';
            badge.style.animation = 'none';
            badge.offsetHeight; // trigger reflow
            badge.style.animation = 'pop 0.3s ease-out forwards';
        } else {
            badge.style.display = 'none';
        }
    }
}

// Attach listeners to generic wishlist buttons globally
document.addEventListener('click', (e) => {
    // Find closest to handle nested SVGs
    const btn = e.target.closest('.add-to-wishlist-btn');
    if (btn) {
        e.preventDefault();
        const id = btn.dataset.id;
        if(id) {
            addToWishlist(id);
            // Optional: Toggle visual active state
            btn.style.color = 'var(--clr-error)';
            btn.querySelector('svg').style.fill = 'var(--clr-error)';
        }
    }
});

/**
 * Mocking Price Drops:
 * Since we don't have webhooks, periodically check favorites visually or pop up
 */
function setupPriceDropSimulation(productId) {
    // In a real app we would check backend on load. 
    // Here we will just randomly show a mock notification for demonstration after a delay
    setTimeout(() => {
        const list = getWishlist();
        if(list.includes(productId) && Math.random() > 0.5) {
            showToast('🔥 انخفض سعر أحد منتجاتك المفضلة! تفقده الآن.');
        }
    }, 45000); // 45 seconds after adding
}
