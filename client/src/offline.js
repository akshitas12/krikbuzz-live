import { useSyncExternalStore } from 'react';

const CACHE = 'krikbuzz-v1'; // same name as in public/sw.js

export function startOffline() {
  // Not used during development, where it would keep old files around
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.ready.then((registration) => {
    const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
    registration.active.postMessage(loaded);
  });
}

// Balls arrive over WebSocket, which is not cached, so we save them ourselves
export async function saveScore(balls) {
  if (!import.meta.env.PROD || !('caches' in window) || !balls.length) return;
  try {
    const cache = await caches.open(CACHE);
    const address = `${import.meta.env.VITE_API_URL}/api/matches/demo/state`;
    const snapshot = { lastSeq: balls.at(-1).seq, recent: balls };
    await cache.put(address, new Response(JSON.stringify(snapshot), {
      headers: { 'Content-Type': 'application/json' },
    }));
  } catch {
    // offline copy is a bonus; ignore a full or blocked storage
  }
}

const watch = (update) => {
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  return () => {
    window.removeEventListener('online', update);
    window.removeEventListener('offline', update);
  };
};

export const useOnline = () => useSyncExternalStore(watch, () => navigator.onLine);