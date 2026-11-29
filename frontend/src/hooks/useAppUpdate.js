import { useCallback, useEffect, useRef, useState } from 'react';

const DEFERRED_KEY = 'entrenhabitos_deferred_build';

/* global __APP_BUILD_ID__, __APP_VERSION__ */
const CURRENT_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.5.0';
const CURRENT_BUILD_ID = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

function isBuildDeferred(buildId) {
  if (!buildId) return false;
  try {
    return window.sessionStorage.getItem(DEFERRED_KEY) === buildId;
  } catch {
    return false;
  }
}

export function useAppUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [availableBuildId, setAvailableBuildId] = useState('');
  const [availableVersion, setAvailableVersion] = useState('');
  const [availableNotes, setAvailableNotes] = useState('');
  const [applying, setApplying] = useState(false);
  const waitingWorkerRef = useRef(null);
  const registrationRef = useRef(null);
  const reloadingRef = useRef(false);

  const revealUpdate = useCallback((remoteBuildId, remoteVersion = '', remoteNotes = '') => {
    const candidateId = remoteBuildId || 'sw-waiting';
    if (isBuildDeferred(candidateId)) return;
    setAvailableBuildId(candidateId);
    if (remoteVersion) setAvailableVersion(remoteVersion);
    if (remoteNotes) setAvailableNotes(remoteNotes);
    setUpdateAvailable(true);
  }, []);

  const checkNow = useCallback(async ({ ignoreDeferred = false } = {}) => {
    if (typeof window === 'undefined' || !import.meta.env.PROD) {
      return { checked: false, hasUpdate: false };
    }

    let foundRemoteUpdate = false;
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const info = await res.json();
        if (info?.buildId && info.buildId !== CURRENT_BUILD_ID) {
          foundRemoteUpdate = true;
          if (ignoreDeferred) {
            try {
              window.sessionStorage.removeItem(DEFERRED_KEY);
            } catch {
              // Ignorar
            }
          }
          revealUpdate(info.buildId, info.version || '', info.releaseNotes || '');
        }
      }
    } catch {
      // Sin conexion o fallo transitorio: ignorar silenciosamente
    }

    try {
      if (registrationRef.current) {
        await registrationRef.current.update();
        if (registrationRef.current.waiting) {
          waitingWorkerRef.current = registrationRef.current.waiting;
          foundRemoteUpdate = true;
          revealUpdate(availableBuildId || 'sw-waiting', availableVersion || CURRENT_VERSION);
        }
      }
    } catch {
      // Ignorar errores de chequeo de SW
    }

    return { checked: true, hasUpdate: foundRemoteUpdate };
  }, [availableBuildId, availableVersion, revealUpdate]);

  useEffect(() => {
    if (typeof window === 'undefined' || !import.meta.env.PROD) return;

    let controllerHandler = null;

    const registerSw = async () => {
      if (!('serviceWorker' in navigator)) return;
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        registrationRef.current = reg;

        if (reg.waiting) {
          waitingWorkerRef.current = reg.waiting;
          revealUpdate('sw-waiting', CURRENT_VERSION);
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorkerRef.current = installing;
              revealUpdate(availableBuildId || 'sw-waiting', CURRENT_VERSION);
            }
          });
        });

        controllerHandler = () => {
          if (reloadingRef.current) return;
          reloadingRef.current = true;
          window.location.reload();
        };
        navigator.serviceWorker.addEventListener('controllerchange', controllerHandler);
      } catch {
        // Fallback por /version.json sigue funcionando
      }
    };

    registerSw();
    checkNow();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkNow();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkNow();
      }
    }, 300_000);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (controllerHandler && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', controllerHandler);
      }
    };
  }, [availableBuildId, checkNow, revealUpdate]);

  const deferUpdate = useCallback(() => {
    const idToDefer = availableBuildId || 'sw-waiting';
    try {
      window.sessionStorage.setItem(DEFERRED_KEY, idToDefer);
    } catch {
      // Ignorar
    }
    setUpdateAvailable(false);
  }, [availableBuildId]);

  const applyUpdate = useCallback(async () => {
    setApplying(true);
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      }
    } catch {
      // Continuar con la recarga
    }

    const waiting = waitingWorkerRef.current || registrationRef.current?.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      window.setTimeout(() => {
        if (!reloadingRef.current) {
          reloadingRef.current = true;
          window.location.reload();
        }
      }, 1200);
      return;
    }

    reloadingRef.current = true;
    window.location.reload();
  }, []);

  return {
    updateAvailable,
    currentVersion: CURRENT_VERSION,
    currentBuildId: CURRENT_BUILD_ID,
    availableBuildId,
    availableVersion,
    availableNotes,
    applying,
    applyUpdate,
    deferUpdate,
    checkNow
  };
}
