import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { config } from '../config/index.js';
import { translations } from './translations.js';

export async function initI18n() {
  await i18next
    .use(LanguageDetector)
    .init({
      lng: localStorage.getItem(config.storageKeys.language) || config.defaultLanguage,
      fallbackLng: 'fr',
      supportedLngs: config.supportedLanguages,
      resources: translations,
      detection: {
        order: ['localStorage', 'navigator'],
        caches: ['localStorage']
      }
    });

  // Set HTML lang and dir attributes
  updateHtmlAttributes();
}

export function changeLanguage(lang) {
  i18next.changeLanguage(lang);
  localStorage.setItem(config.storageKeys.language, lang);
  updateHtmlAttributes();
  window.location.reload(); // Reload to apply changes
}

export function getCurrentLanguage() {
  return i18next.language;
}

export function t(key, options) {
  return i18next.t(key, options);
}

function updateHtmlAttributes() {
  const html = document.documentElement;
  const lang = i18next.language;
  html.setAttribute('lang', lang);
  html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  
  // Update body font class for Arabic
  if (lang === 'ar') {
    document.body.classList.add('font-arabic');
  } else {
    document.body.classList.remove('font-arabic');
  }
}
