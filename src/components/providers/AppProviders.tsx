'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { DICTIONARY, isValidLang } from '@/lib/i18n/dictionary';
import type { Dictionary, LangCode, ThemeMode } from '@/lib/i18n/types';

interface AppContextValue {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: Dictionary;
  theme: ThemeMode;
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en');
  const [theme, setThemeState] = useState<ThemeMode>('alabaster');

  useEffect(() => {
    const savedLang = window.localStorage.getItem('miguel_lang');
    if (isValidLang(savedLang)) {
      setLangState(savedLang);
    }
    const savedTheme = window.localStorage.getItem('miguel_theme');
    if (savedTheme === 'obsidian' || savedTheme === 'alabaster') {
      setThemeState(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.setAttribute('data-theme', 'alabaster');
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Silent registration failure in unsupported embedded views
      });
    }
  }, []);

  const setLang = (next: LangCode) => {
    setLangState(next);
    window.localStorage.setItem('miguel_lang', next);
    document.cookie = `miguel_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
  };

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'alabaster' ? 'obsidian' : 'alabaster';
    setThemeState(next);
    window.localStorage.setItem('miguel_theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: DICTIONARY[lang],
        theme,
        toggleTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProviders');
  return ctx;
}
