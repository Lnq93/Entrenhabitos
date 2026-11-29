import { useCallback, useEffect, useState } from 'react';

const THEME_KEY = 'entrenhabitos_theme';

function readInitialTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Fallback silencioso
  }
  return 'dark';
}

export function applyThemeToDocument(theme) {
  if (typeof document === 'undefined') return;
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = safeTheme;
  if (safeTheme === 'light') {
    document.documentElement.classList.remove('dark');
  } else {
    document.documentElement.classList.add('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', safeTheme === 'light' ? '#f4f7f5' : '#090d16');
  }
}

export function useTheme(preferredUserTheme = null) {
  const [theme, setThemeState] = useState(readInitialTheme);

  useEffect(() => {
    if (preferredUserTheme === 'light' || preferredUserTheme === 'dark') {
      setThemeState(preferredUserTheme);
      try {
        window.localStorage.setItem(THEME_KEY, preferredUserTheme);
      } catch {
        // Ignorar
      }
    }
  }, [preferredUserTheme]);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    const safe = nextTheme === 'light' ? 'light' : 'dark';
    setThemeState(safe);
    try {
      window.localStorage.setItem(THEME_KEY, safe);
    } catch {
      // Ignorar
    }
    applyThemeToDocument(safe);
    return safe;
  }, []);

  const toggleTheme = useCallback(() => {
    return setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [setTheme, theme]);

  return { theme, setTheme, toggleTheme };
}
