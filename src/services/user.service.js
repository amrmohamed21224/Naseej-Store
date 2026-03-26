/**
 * User & Authentication Service Layer
 * File: src/services/user.service.js
 */
import ApiClient from '../api/ApiClient.js';
import { appStore } from '../core/AppState.js';

export default class UserService {
    
    /**
     * Authenticate user with backend
     */
    static async login(email, password) {
        try {
            // Calls a generic JWT / Woo Auth endpoint (assuming standard setup)
            const response = await ApiClient.post('/auth/generate_auth_cookie', { 
                username: email, 
                password 
            });
            
            const userData = {
                id: response.user.id,
                name: response.user.displayname,
                email: email,
                token: response.cookie // Auth Token
            };

            appStore.dispatch('SET_USER_DATA', userData);
            return userData;
        } catch (error) {
            console.error('[UserService] Login failed:', error);
            throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
        }
    }

    /**
     * Clear local session and user data
     */
    static logout() {
        appStore.dispatch('SET_USER_DATA', null);
        // Clean up sensitive local state on logout
        appStore.dispatch('CLEAR_CART'); 
    }

    /**
     * Check auth state synchronously
     */
    static isLoggedIn() {
        return !!appStore.state.userData && !!appStore.state.userData.token;
    }

    /**
     * Fetch standard WooCommerce Customer Profile
     */
    static async getProfile() {
        if (!this.isLoggedIn()) return null;
        
        try {
            const data = await ApiClient.get(`/customers/${appStore.state.userData.id}`);
            return data; // Needs formatter depending on UI needs
        } catch (error) {
            console.error('[UserService] Fetch profile failed:', error);
            return null;
        }
    }
}
