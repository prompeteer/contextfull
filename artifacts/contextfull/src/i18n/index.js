const en = require('./en');
const { localeCodes } = require('./languages');

const translationCache = { en };

let translationsLoaded = false;

function loadTranslations() {
  if (translationsLoaded) return;
  try {
    const batch1 = require('./translations-batch1');
    const batch2 = require('./translations-batch2');
    const batch3 = require('./translations-batch3');
    Object.assign(translationCache, batch1, batch2, batch3);
  } catch (e) {
    console.warn('Translation files not found, using English fallback for all locales');
  }
  translationsLoaded = true;
}

function getTranslations(locale) {
  loadTranslations();
  // Merge over English so any key missing from a locale falls back to English
  // instead of rendering as undefined.
  if (translationCache[locale]) return { ...en, ...translationCache[locale] };
  const baseLocale = locale.split('-')[0];
  if (translationCache[baseLocale]) return { ...en, ...translationCache[baseLocale] };
  return en;
}

module.exports = { getTranslations };
