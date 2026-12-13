import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { applyTheme, getCurrentTheme, getSavedTheme, saveTheme, type Theme } from './theme';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Makes the current theme available to every component (through React "context",
 * a way to share a value with the whole app without passing it down by hand).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  // Start from what the index.html script already applied, so nothing flickers.
  const [theme, setTheme] = useState<Theme>(getCurrentTheme);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark';
      applyTheme(next, { animate: true });
      saveTheme(next);
      return next;
    });
  }, []);

  // Until the person chooses, follow the device if its setting changes (e.g. at sunset).
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => {
      if (getSavedTheme()) return;
      const next: Theme = event.matches ? 'dark' : 'light';
      applyTheme(next, { animate: true });
      setTheme(next);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
}
