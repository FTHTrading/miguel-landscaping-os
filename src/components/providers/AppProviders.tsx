'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DICTIONARY, isValidLang } from '@/lib/i18n/dictionary';
import type { Dictionary, LangCode, ThemeMode } from '@/lib/i18n/types';

export interface LiveBrandConfig {
  company_name: string;
  heritage_badge: string;
  primary_city: string;
  service_area: string;
  phone_display: string;
}

const DEFAULT_BRAND: LiveBrandConfig = {
  company_name: "Miguel's Landscaping",
  heritage_badge: 'Central Florida Craft Since 2006',
  primary_city: 'St. Cloud & Greater Orlando, FL',
  service_area: 'Osceola & Orange Counties, FL',
  phone_display: '(407) 555-0194',
};

interface AppContextValue {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: Dictionary;
  theme: ThemeMode;
  toggleTheme: () => void;
  brand: LiveBrandConfig;
  refreshBrand: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en');
  const [theme, setThemeState] = useState<ThemeMode>('alabaster');
  const [brand, setBrand] = useState<LiveBrandConfig>(DEFAULT_BRAND);

  const refreshBrand = useCallback(async () => {
    try {
      const res = await fetch('/api/brand');
      if (res.ok) {
        const json = await res.json();
        if (json.brand) setBrand(json.brand);
      }
    } catch {
      // Keep default brand when offline
    }
  }, []);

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

    refreshBrand();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Silent registration failure in unsupported embedded views
      });
    }
  }, [refreshBrand]);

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
        brand,
        refreshBrand,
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
