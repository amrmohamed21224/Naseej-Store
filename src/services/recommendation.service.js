/**
 * Recommendation & Machine Learning (Mock) Service Layer
 * File: src/services/recommendation.service.js
 */
import { appStore } from '../core/AppState.js';
import ProductService from './product.service.js';

export default class RecommendationService {
    
    /**
     * Domain Logic: Predict perfect apparel size based on height and weight.
     * Extracts pure computation from the Size Advisor UI Component.
     */
    static recommendSize(height_cm, weight_kg) {
        const height = parseFloat(height_cm);
        const weight = parseFloat(weight_kg);

        if (!height || !weight || height <= 0 || weight <= 0) {
            throw new Error('يرجى التأكد من إدخال الطول والوزن بشكل صحيح.');
        }

        const bmiProxy = weight / (height / 100);
        let recommendedSize = 'M';
        
        if (bmiProxy < 45 && height < 165) recommendedSize = 'XS';
        else if (bmiProxy < 55 && height < 170) recommendedSize = 'S';
        else if (bmiProxy >= 55 && bmiProxy < 70 && height >= 160 && height < 180) recommendedSize = 'M';
        else if (bmiProxy >= 70 && bmiProxy < 85 && height >= 170 && height < 190) recommendedSize = 'L';
        else if (bmiProxy >= 85 && bmiProxy < 100 && height >= 175) recommendedSize = 'XL';
        else if (bmiProxy >= 100) recommendedSize = 'XXL';

        // Persist standard profile in Store
        appStore.dispatch('UPDATE_STYLE_PROFILE', {
            height: height_cm,
            weight: weight_kg,
            predictedSize: recommendedSize
        });

        return recommendedSize;
    }

    /**
     * Fetches outfit correlations. For example, "Frequently bought together" 
     * or "Cross-Sells" assigned directly via WooCommerce.
     * @param {number} baseProductId 
     */
    static async getOutfitSuggestions(baseProductId) {
        try {
            const product = await ProductService.getProductById(baseProductId);
            const relatedIds = product.relatedIds || [];
            
            if (relatedIds.length === 0) return []; // No related products assigned
            
            // Fetch those highly coupled products
            const relatedProducts = await ProductService.getProducts({ 
                include: relatedIds.join(','),
                per_page: 4 
            });

            return relatedProducts;
        } catch (error) {
            console.error('[RecommendationService] Could not fetch suggestions', error);
            return [];
        }
    }
}
