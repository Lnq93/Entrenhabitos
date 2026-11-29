import { useEffect, useState } from 'react';

/**
 * Mantiene montado un modal durante la animacion de salida para evitar cortes bruscos.
 */
export function useAnimatedOpen(open, exitMs = 200) {
  const [rendered, setRendered] = useState(Boolean(open));
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return undefined;
    }
    if (!rendered) return undefined;
    setClosing(true);
    const timer = setTimeout(() => {
      setRendered(false);
      setClosing(false);
    }, exitMs);
    return () => clearTimeout(timer);
  }, [open, exitMs, rendered]);

  return {
    rendered,
    closing,
    backdropClass: closing ? 'animate-backdrop-out' : 'animate-backdrop-in',
    sheetClass: closing ? 'animate-sheet-out' : 'animate-sheet-in'
  };
}
