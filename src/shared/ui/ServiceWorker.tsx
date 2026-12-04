'use client';
import { useEffect } from 'react';

/** Registers /sw.js (offline page only). Also takes over from any stale worker another app left on this origin. */
export function ServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
  }, []);
  return null;
}
