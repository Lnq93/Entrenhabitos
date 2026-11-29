import { useCallback, useEffect, useRef, useState } from 'react';
import { getThemeMeta, normalizeThemeId } from '../data/themes.js';

const THEME_KEY = 'entrenhabitos_theme';

function readInitialTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved) return normalizeThemeId(saved);
  } catch {
    // Fallback silencioso
  }
  return 'dark';
}

export function applyThemeToDocument(theme) {
  if (typeof document === 'undefined') return;
  const meta = getThemeMeta(theme);
  const root = document.documentElement;
  root.dataset.theme = meta.id;
  if (meta.isLight) {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', meta.metaColor);
  }
}

export function useTheme(preferredUserTheme = null) {
  const [theme, setThemeState] = useState(readInitialTheme);
  const transitionTimerRef = useRef(null);

  useEffect(() => {
    if (preferredUserTheme) {
      const normalized = normalizeThemeId(preferredUserTheme);
      setThemeState(normalized);
      try {
        window.localStorage.setItem(THEME_KEY, normalized);
      } catch {
        // Ignorar
      }
    }
  }, [preferredUserTheme]);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const setTheme = useCallback((nextTheme, sourceEvent = null) => {
    const safe = normalizeThemeId(nextTheme);
    const commitDomUpdate = () => {
      setThemeState(safe);
      try {
        window.localStorage.setItem(THEME_KEY, safe);
      } catch {
        // Ignorar
      }
      applyThemeToDocument(safe);
    };

    if (typeof document === 'undefined') {
      commitDomUpdate();
      return safe;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const root = document.documentElement;

    if (!prefersReduced && typeof document.startViewTransition === 'function' && sourceEvent) {
      try {
        const rect = sourceEvent.currentTarget?.getBoundingClientRect?.();
        const x = sourceEvent.clientX || (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
        const y = sourceEvent.clientY || (rect ? rect.top + rect.height / 2 : window.innerHeight / 2);
        const maxRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );
        root.style.setProperty('--theme-vt-x', `${Math.round(x)}px`);
        root.style.setProperty('--theme-vt-y', `${Math.round(y)}px`);
        root.style.setProperty('--theme-vt-r', `${Math.ceil(maxRadius)}px`);

        document.startViewTransition(() => {
          commitDomUpdate();
        });
        return safe;
      } catch {
        // Fallback a transicion CSS uniforme si ViewTransition falla
      }
    }

    if (!prefersReduced) {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      root.classList.add('theme-transitioning');
      commitDomUpdate();
      transitionTimerRef.current = setTimeout(() => {
        root.classList.remove('theme-transitioning');
      }, 420);
    } else {
      commitDomUpdate();
    }

    return safe;
  }, []);

  const toggleTheme = useCallback(
    (sourceEvent = null) => {
      return setTheme(theme === 'dark' ? 'light' : 'dark', sourceEvent);
    },
    [setTheme, theme]
  );

  return { theme, setTheme, toggleTheme };
}
