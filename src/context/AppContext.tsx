import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Locale } from '../content/canonical.ts';
import { DICTIONARIES, type Dictionary } from '../content/i18n.ts';

export type ThemePreference = 'light' | 'dark' | 'system';

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: Dictionary;
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  route: string;
  navigate: (to: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function resolveInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const path = window.location.pathname;
  if (path.startsWith('/ar')) return 'ar';
  const saved = localStorage.getItem('nm-locale');
  return saved === 'ar' ? 'ar' : 'en';
}

function resolveInitialTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'dark';
  const saved = localStorage.getItem('nm-theme');
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  return 'dark';
}

function normalizeRoute(pathname: string): string {
  const clean = pathname.replace(/^\/(en|ar)(?=\/|$)/, '');
  return clean === '' ? '/' : clean;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(resolveInitialLocale);
  const [theme, setThemeState] = useState<ThemePreference>(resolveInitialTheme);
  const [route, setRoute] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/',
  );

  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = locale === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('nm-locale', locale);
  }, [locale]);

  useEffect(() => {
    const apply = (pref: ThemePreference) => {
      const resolved =
        pref === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : pref;
      document.documentElement.classList.toggle('dark', resolved === 'dark');
      document.documentElement.classList.toggle('light', resolved === 'light');
    };
    apply(theme);
    localStorage.setItem('nm-theme', theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => apply('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      if (window.location.pathname.startsWith('/ar')) {
        setLocaleState('ar');
      } else if (window.location.pathname.startsWith('/en')) {
        setLocaleState('en');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setLocale = (nextLocale: Locale) => {
    setLocaleState(nextLocale);
    const currentSearch = window.location.search;
    const currentRoute = normalizeRoute(window.location.pathname);
    const nextUrl = `/${nextLocale}${currentRoute === '/' ? '' : currentRoute}${currentSearch}`;
    window.history.replaceState({}, '', nextUrl);
  };

  const navigate = (to: string) => {
    const [rawPath, rawSearch] = to.split('?');
    const cleanPath = rawPath === '/' ? '' : rawPath;
    const nextUrl = `/${locale}${cleanPath}${rawSearch ? `?${rawSearch}` : ''}`;

    const commit = () => {
      window.history.pushState({}, '', nextUrl);
      setRoute(rawPath || '/');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };

    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (doc.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      doc.startViewTransition(commit);
    } else {
      commit();
    }
  };

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        t: DICTIONARIES[locale],
        theme,
        setTheme: setThemeState,
        route,
        navigate,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
