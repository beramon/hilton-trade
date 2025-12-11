module.exports = {
    // MongoDB Configuration
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/hilton-trade',

    // JWT Configuration
    JWT_SECRET: process.env.JWT_SECRET || 'hilton-trade-secret-key-2025-very-secure-change-in-production',
    JWT_EXPIRES_IN: '7d', // 7 days
    JWT_REFRESH_EXPIRES_IN: '30d', // 30 days

    // Server Configuration
    PORT: process.env.PORT || 5000,
    NODE_ENV: process.env.NODE_ENV || 'development',

    // CORS Configuration
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',

    // Exchange Rate API
    EXCHANGE_RATE_API: 'https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/',
    DEFAULT_USD_TO_UZS: 12500,

    // Gemini AI
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || 'AIzaSyDuVmtN9K0JqAG4R7XZk_Md8V2qBrY8Qhc',

    // Pagination
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100
};
