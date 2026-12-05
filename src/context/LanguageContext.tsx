import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppLang = 'ur' | 'en';

interface LanguageContextValue {
  lang: AppLang;
  isRtl: boolean;
  setLang: (next: AppLang) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<AppLang>('ur');
  const isRtl = lang === 'ur';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  }, [lang, isRtl]);

  return (
    <LanguageContext.Provider value={{ lang, isRtl, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
