/**
 * Loyalty Points Module
 * Handles earning and redeeming points stored locally
 */
import CONFIG from './config.js';

const LOYALTY_KEY = 'anq_loyalty_points';

export function getPoints() {
    return parseInt(localStorage.getItem(LOYALTY_KEY)) || 0;
}

export function addPoints(amount) {
    const current = getPoints();
    const newTotal = current + amount;
    localStorage.setItem(LOYALTY_KEY, newTotal);
    updateLoyaltyUI();
}

/**
 * Convert points to base currency discount
 * Returns value in base currency (e.g. EGP)
 */
export function exchangePoints(pointsToUse) {
    const current = getPoints();
    if(pointsToUse > current) pointsToUse = current;
    
    // Decrease balance
    localStorage.setItem(LOYALTY_KEY, current - pointsToUse);
    updateLoyaltyUI();
    
    // Return EGP value
    return pointsToUse / CONFIG.POINTS_EXCHANGE_RATE;
}

export function initLoyaltyDisplay() {
    updateLoyaltyUI();
}

function updateLoyaltyUI() {
    const el = document.getElementById('header-points-count');
    if (el) {
        const pts = getPoints();
        el.innerText = pts;
        
        // Minor grow animation
        el.parentElement.style.transform = 'scale(1.1)';
        setTimeout(() => el.parentElement.style.transform = 'scale(1)', 200);
    }
}
