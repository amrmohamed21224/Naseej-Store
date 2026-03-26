/**
 * Environment Configuration
 * File: src/config/env.js
 *
 * ⚠️  SECURITY: Never commit real WC credentials to version control.
 *     In production, move API calls behind a backend proxy.
 */
export const ENV = {
    API_BASE_URL:       'https://your-store.com/wp-json/wc/v3',
    USE_MOCK_DATA:      true, // Toggle this to false to use actual API
    WC_CONSUMER_KEY:    'ck_REPLACE_WITH_YOUR_KEY',
    WC_CONSUMER_SECRET: 'cs_REPLACE_WITH_YOUR_SECRET',
    CURRENCY_SYMBOL:    'ج.م',
    CURRENCY_CODE:      'EGP',
    DEFAULT_LOCALE:     'ar-EG',
    STORE_NAME:         'نسيج',
    FREE_SHIPPING_THRESHOLD: 1000,   // EGP
};
