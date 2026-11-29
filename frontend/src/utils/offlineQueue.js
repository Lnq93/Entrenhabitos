const DB_NAME = 'entrenhabitos_offline';
const STORE_NAME = 'checkin_queue';
const LS_FALLBACK_KEY = 'entrenhabitos_offline_queue_v1';

function openQueueDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('INDEXEDDB_UNAVAILABLE'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'localId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('INDEXEDDB_OPEN_FAILED'));
  });
}

function readLsQueue() {
  try {
    return JSON.parse(window.localStorage.getItem(LS_FALLBACK_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeLsQueue(items) {
  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // Ignorar
  }
}

export async function listQueuedCheckIns(studentId) {
  try {
    const db = await openQueueDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const all = req.result || [];
        resolve(studentId ? all.filter((i) => Number(i.studentId) === Number(studentId)) : all);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    const all = readLsQueue();
    return studentId ? all.filter((i) => Number(i.studentId) === Number(studentId)) : all;
  }
}

export async function enqueueCheckIn(studentId, payload) {
  const item = {
    localId: `off_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    studentId,
    payload,
    createdAtUtc: new Date().toISOString()
  };

  try {
    const db = await openQueueDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const current = readLsQueue();
    current.push(item);
    writeLsQueue(current);
  }
  return item;
}

export async function removeQueuedCheckIn(localId) {
  try {
    const db = await openQueueDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(localId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const next = readLsQueue().filter((i) => i.localId !== localId);
    writeLsQueue(next);
  }
}
