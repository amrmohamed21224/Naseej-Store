/**
 * Global Configuration File
 * Contains all API keys, endpoints, and application settings
 */
const CONFIG = {
    // WooCommerce Setup
    WOO_API_URL: 'https://your-store.com/wp-json/wc/v3',
    CONSUMER_KEY: 'ck_your_consumer_key_here',
    CONSUMER_SECRET: 'cs_your_consumer_secret_here',
    
    // Application Settings
    DEFAULT_CURRENCY: 'EGP',
    CURRENCY_SYMBOL: 'ج.م',
    LANGUAGE: 'ar', // Default Arabic natively
    
    // Loyalty Program
    POINTS_PER_ORDER_PERCENTAGE: 5, // Earn 5% of order value as points
    POINTS_EXCHANGE_RATE: 10, // 10 points = 1 EGP
    
    // UI Settings
    THEME: 'light', // 'light' or 'dark'
    SOCIAL_PROOF_INTERVAL_MS: 45000, // 45 seconds between notifications
    
    // Paths
    PAGES_PATH: '/pages/',
    COMPONENTS_PATH: '/components/'
};

export default CONFIG;
