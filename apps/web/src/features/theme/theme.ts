/**
 * Theme logic, kept free of React so it is easy to test and reason about.
 * The same rules run in the tiny script inside index.html (before React loads).
 */
export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'meridian-theme';
const THEME_COLORS: Record<Theme, string> = { light: '#F7F5F1', dark: '#121110' };

/** The theme currently shown on the page. */
export function getCurrentTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/** Did the person choose a theme themselves (rather than following the device)? */
export function getSavedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null; // Storage can be blocked (e.g. strict privacy settings): fall back gracefully.
  }
}

export function applyTheme(theme: Theme, { animate = false } = {}): void {
  const root = document.documentElement;
  if (animate) {
    root.classList.add('theme-transition');
    window.setTimeout(() => root.classList.remove('theme-transition'), 250);
  }
  root.classList.toggle('dark', theme === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Not saved, but the switch still works for this visit.
  }
}
