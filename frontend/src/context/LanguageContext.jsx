import React, { createContext, useContext, useState } from 'react';
import { LANGUAGES, TRANSLATIONS } from '../localization';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem('smartcrop_lang') || 'en');

  const setLanguage = (code) => {
    if (TRANSLATIONS[code]) {
      localStorage.setItem('smartcrop_lang', code);
      setLanguageState(code);
    }
  };

  const t = (path) => {
    const parts = path.split('.');
    let cur = TRANSLATIONS[language] || TRANSLATIONS.en;
    for (const p of parts) {
      cur = cur?.[p];
    }
    if (cur !== undefined) return cur;

    let fallback = TRANSLATIONS.en;
    for (const p of parts) {
      fallback = fallback?.[p];
    }
    return fallback ?? path;
  };

  const speechLang = LANGUAGES.find((l) => l.code === language)?.speechLang || 'en-IN';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, speechLang, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
