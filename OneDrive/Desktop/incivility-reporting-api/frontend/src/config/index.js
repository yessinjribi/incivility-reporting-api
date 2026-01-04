export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000/api/v1',
  recaptchaSiteKey: import.meta.env.VITE_RECAPTCHA_SITE_KEY || '',
  frontendUrl: import.meta.env.VITE_FRONTEND_URL || 'http://127.0.0.1:5173',
  
  // Storage keys
  storageKeys: {
    accessToken: 'access_token',
    refreshToken: 'refresh_token',
    userRole: 'user_role',
    userDepartment: 'user_department',
    userMunicipality: 'user_municipality',
    language: 'app_language'
  },
  
  // Default language
  defaultLanguage: 'fr',
  
  // Supported languages
  supportedLanguages: ['fr', 'en', 'ar'],
  
  // Photo upload limits
  maxPhotoSize: 5 * 1024 * 1024, // 5MB
  maxPhotosPerReport: 10,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'],
  
  // Map configuration
  map: {
    defaultCenter: [36.8065, 10.1815], // Tunisia coordinates
    defaultZoom: 8,
    maxZoom: 18,
    minZoom: 6
  }
};
