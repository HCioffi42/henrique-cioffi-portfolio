import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';

/**
 * Initializes the i18next instance with the specified configurations.
 * Loads the HttpBackend for lazy loading from public folder and the LanguageDetector for persistence.
 * Brazilian Portuguese is the default: a visitor sees English only after choosing it, and that
 * choice is kept in localStorage.
 */
i18n
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'pt',
    debug: false,
    interpolation: {
      escapeValue: false, // React already escapes values to prevent XSS.
    },
    backend: {
      loadPath: '/locales/{{lng}}/translation.json',
    },
    // HC: The browser language is not consulted, so every new visitor starts in Portuguese.
    // The storage key differs from the i18next default ('i18nextLng') on purpose: earlier builds
    // forced English and wrote 'en' under that key on every first visit, so its value does not
    // reflect a choice the visitor made.
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'language',
      caches: ['localStorage'],
    },
  });

export default i18n;
