/**
 * Main Application State Configuration
 * File: src/core/AppState.js
 */

import Store from './Store.js';

// Self-reference import trick: markStorageWrite must be usable inside mutations
// We use a module-level flag instead (see bottom of file)

// Load initial states from LocalStorage or API if available safely
const getLocalState = (key, defaultVal) => {
    try {
        const stored = localStorage.getItem(key);
        return stored ? JSON.parse(stored) : defaultVal;
    } catch {
        return defaultVal;
    }
};

const initialState = {
    cart: getLocalState('app_cart', []),
    wishlist: getLocalState('app_wishlist', []),
    userData: getLocalState('app_user', null),
    styleProfile: getLocalState('app_style', {}),  // height, weight, sizes, preferred style
    loyaltyPoints: getLocalState('app_points', 0),

    // ── NEW FEATURE SLICES ──────────────────────────────────────────────
    outfits: getLocalState('app_outfits', []),     // Saved complete outfits
    styleQuiz: getLocalState('app_quiz', null),    // Answers + computed taste profile
    bundles: getLocalState('app_bundles', []),     // AI-suggested product bundles
    // ────────────────────────────────────────────────────────────────────

    ui: {
        isCartOpen: false,
        isChatbotOpen: false,
        theme: getLocalState('app_theme', 'dark'),
        language: 'ar',
        notifications: []
    },

    // ── RECOMMENDATION TRACKING ──────────────────────────────────────────────
    viewHistory: getLocalState('app_view_history', []),  // rolling window of last 50 views
};

const mutations = {
    /* --- CART MUTATIONS --- */
    ADD_TO_CART(state, productPayload) {
        const index = state.cart.findIndex(
            item => item.product_id === productPayload.product_id && item.size === productPayload.size
        );

        // Feature: Prevent adding the exact same product multiple times from the website anywhere.
        if (index > -1) {
            return; // Item already exists, don't duplicate or alter quantity
        }

        const newCart = [...state.cart, productPayload];

        localStorage.setItem('app_cart', JSON.stringify(newCart));
        state.cart = newCart;
    },

    
    REMOVE_FROM_CART(state, indexToRemove) {
        const newCart = state.cart.filter((_, i) => i !== indexToRemove);
        localStorage.setItem('app_cart', JSON.stringify(newCart));
        state.cart = newCart;
    },

    UPDATE_CART_ITEM(state, { index, quantity }) {
        const newCart = state.cart.map((item, i) =>
            i === index ? { ...item, quantity: Math.max(1, quantity) } : item
        );
        localStorage.setItem('app_cart', JSON.stringify(newCart));
        state.cart = newCart;   // top-level reassignment → Proxy fires → subscribers notified
    },

    CLEAR_CART(state) {
        state.cart = [];
        localStorage.setItem('app_cart', JSON.stringify([]));
    },

    /* --- WISHLIST MUTATIONS --- */
    ADD_TO_WISHLIST(state, productId) {
        let list = [...state.wishlist];
        if (!list.includes(productId)) {
            list.push(productId);
            _skipNextKey = 'app_wishlist';
            localStorage.setItem('app_wishlist', JSON.stringify(list));
            state.wishlist = list;
        }
    },
    
    REMOVE_FROM_WISHLIST(state, productId) {
        let list = [...state.wishlist];
        if (list.includes(productId)) {
            list = list.filter(id => id !== productId);
            _skipNextKey = 'app_wishlist';
            localStorage.setItem('app_wishlist', JSON.stringify(list));
            state.wishlist = list;
        }
    },

    /* --- LOYALTY MUTATIONS --- */
    UPDATE_LOYALTY_POINTS(state, newPoints) {
        state.loyaltyPoints = newPoints;
        localStorage.setItem('app_points', JSON.stringify(newPoints));
    },

    /* --- USER DATA & STYLE PROFILE --- */
    SET_USER_DATA(state, obj) {
        state.userData = obj;
        localStorage.setItem('app_user', JSON.stringify(obj));
    },

    UPDATE_STYLE_PROFILE(state, profileObj) {
        let currentProfile = { ...state.styleProfile, ...profileObj };
        state.styleProfile = currentProfile;
        localStorage.setItem('app_style', JSON.stringify(currentProfile));
    },

    /* --- UI STATE MUTATIONS --- */
    TOGGLE_CART_DRAWER(state) {
        state.ui = { ...state.ui, isCartOpen: !state.ui.isCartOpen };
    },

    TOGGLE_CHATBOT(state) {
        state.ui = { ...state.ui, isChatbotOpen: !state.ui.isChatbotOpen };
    },

    PUSH_NOTIFICATION(state, messageObj) {
        let notifs = [...state.ui.notifications, messageObj];
        state.ui = { ...state.ui, notifications: notifs };
    },

    /* --- OUTFIT MUTATIONS --- */
    SAVE_OUTFIT(state, outfit) {
        const updated = [...state.outfits, { ...outfit, savedAt: Date.now() }];
        localStorage.setItem('app_outfits', JSON.stringify(updated));
        state.outfits = updated;
    },

    DELETE_OUTFIT(state, outfitId) {
        const updated = state.outfits.filter(o => o.id !== outfitId);
        localStorage.setItem('app_outfits', JSON.stringify(updated));
        state.outfits = updated;
    },

    /* --- STYLE QUIZ MUTATIONS --- */
    SAVE_QUIZ_RESULT(state, quizResult) {
        localStorage.setItem('app_quiz', JSON.stringify(quizResult));
        state.styleQuiz = quizResult;
        // Merge quiz-inferred preferences into the style profile
        state.styleProfile = { ...state.styleProfile, ...quizResult.inferredProfile };
        localStorage.setItem('app_style', JSON.stringify(state.styleProfile));
    },

    /* --- BUNDLE MUTATIONS --- */
    SET_BUNDLES(state, bundles) {
        localStorage.setItem('app_bundles', JSON.stringify(bundles));
        state.bundles = bundles;
    },

    /* --- TRACKING MUTATIONS (used by RecommendationService) --- */
    TRACK_VIEW(state, { productId, categories, tags, price, timestamp }) {
        const history  = state.viewHistory ?? [];
        const updated  = [
            { productId, categories, tags, price, timestamp },
            ...history.filter(v => v.productId !== productId),
        ].slice(0, 50);   // rolling window of last 50 views

        state.viewHistory = updated;
        try { localStorage.setItem('app_view_history', JSON.stringify(updated)); } catch { /* quota */ }
    }
};

// Export singleton instance of the store
export const appStore = new Store({
    initialState,
    mutations
});

// ── Cross-tab sync (only for OTHER tabs, not the tab that wrote) ─────────
let _skipNextKey = null;

export function markStorageWrite(key) { _skipNextKey = key; }

window.addEventListener('storage', (e) => {
    if (!e.newValue) return;
    if (_skipNextKey === e.key) { _skipNextKey = null; return; } // same tab wrote it — skip
    try {
        const val = JSON.parse(e.newValue);
        if (e.key === 'app_cart') {
            appStore.state.cart = val;
        } else if (e.key === 'app_wishlist') {
            appStore.state.wishlist = val;
        } else if (e.key === 'app_theme') {
            appStore.state.ui = { ...appStore.state.ui, theme: val };
            document.documentElement.dataset.theme = val;
        }
    } catch { /* ignore parsing errors */ }
});
