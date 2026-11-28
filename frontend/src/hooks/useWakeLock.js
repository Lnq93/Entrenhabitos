import { useCallback, useEffect, useRef, useState } from 'react';

export function useWakeLock() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [active, setActive] = useState(false);
  const sentinelRef = useRef(null);

  const release = useCallback(async () => {
    if (sentinelRef.current) {
      try {
        await sentinelRef.current.release();
      } catch {
        // Ignorar si ya fue liberado
      }
      sentinelRef.current = null;
    }
    setActive(false);
  }, []);

  const toggle = useCallback(async () => {
    if (!supported) return false;
    if (active) {
      await release();
      return false;
    }
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setActive(true);
      sentinel.addEventListener('release', () => {
        sentinelRef.current = null;
        setActive(false);
      });
      return true;
    } catch {
      setActive(false);
      return false;
    }
  }, [active, release, supported]);

  useEffect(() => {
    return () => {
      if (sentinelRef.current) {
        sentinelRef.current.release().catch(() => {});
      }
    };
  }, []);

  return { supported, active, toggle, release };
}
