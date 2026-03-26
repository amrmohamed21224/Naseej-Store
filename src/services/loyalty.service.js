/**
 * Loyalty Points Service
 * File: src/services/loyalty.service.js
 * 
 * Handles user loyalty points, earning, and redeeming logic securely.
 * Structured to be easily swappable with a WooCommerce backend API in the future.
 */

const STORAGE_KEY = 'naseej_loyalty_data';

// Loyalty Configuration rules
export const LOYALTY_CONFIG = {
    EARN_RATE: 0.05,        // Earn 5% of order total back as points
    REDEMPTION_VALUE: 1,    // 1 point = 1 EGP discount
};

class LoyaltyService {
    constructor() {
        this._initDB();
    }

    _initDB() {
        if (!localStorage.getItem(STORAGE_KEY)) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                userId: 'default_user_1', // Scalable for real authentication
                totalPoints: 0,
                history: []
            }));
        }
    }

    _getDB() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY));
        } catch {
            return { userId: 'default_user_1', totalPoints: 0, history: [] };
        }
    }

    _saveDB(db) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }

    /**
     * Get current available points
     * @returns {number} Available points
     */
    getPoints() {
        return this._getDB().totalPoints;
    }

    /**
     * Add points after a successful order
     * @param {number} orderTotal - Total paid amount AFTER discounts
     * @param {string} orderId - Reference Order ID
     * @returns {number} Points earned
     */
    addPoints(orderTotal, orderId) {
        if (!orderTotal || orderTotal <= 0) return 0;
        
        const earned = Math.floor(orderTotal * LOYALTY_CONFIG.EARN_RATE);
        const db = this._getDB();
        
        db.totalPoints += earned;
        db.history.push({
            id: `earn_${Date.now()}_${Math.random().toString(36).substr(2,4)}`,
            orderId,
            type: 'EARN',
            amount: earned,
            timestamp: new Date().toISOString()
        });

        this._saveDB(db);
        return earned;
    }

    /**
     * Redeem points to apply a discount
     * @param {number} pointsToRedeem - Amount of points to use
     * @param {string} orderId - Reference Order ID being paid
     * @returns {number} Discount amount in currency
     */
    redeemPoints(pointsToRedeem, orderId) {
        const db = this._getDB();
        
        if (pointsToRedeem <= 0) throw new Error('Invalid points amount');
        if (pointsToRedeem > db.totalPoints) {
            throw new Error('Insufficient points balance');
        }

        db.totalPoints -= pointsToRedeem;
        db.history.push({
            id: `redeem_${Date.now()}_${Math.random().toString(36).substr(2,4)}`,
            orderId,
            type: 'REDEEM',
            amount: -pointsToRedeem,
            timestamp: new Date().toISOString()
        });

        this._saveDB(db);
        
        // Return cash value (discount)
        return pointsToRedeem * LOYALTY_CONFIG.REDEMPTION_VALUE;
    }
}

export default new LoyaltyService();
