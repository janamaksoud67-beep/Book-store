'use client';
import { useSyncExternalStore } from 'react';

/** Tiny localStorage-backed store with cross-tab sync, SSR-safe via useSyncExternalStore. */
export function createLocalStore<T>(key: string, fallback: T) {
  let cache: T | undefined;
  const listeners = new Set<() => void>();
  const read = (): T => {
    if (cache !== undefined) return cache;
    try { const raw = localStorage.getItem(key); cache = raw ? (JSON.parse(raw) as T) : fallback; } catch { cache = fallback; }
    return cache!;
  };
  const write = (next: T) => {
    cache = next;
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* quota / private mode */ }
    listeners.forEach(l => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => { if (e.key === key) { cache = undefined; l(); } };
    window.addEventListener('storage', onStorage);
    return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
  };
  const use = () => useSyncExternalStore(subscribe, read, () => fallback);
  return { get: read, set: write, update: (fn: (prev: T) => T) => write(fn(read())), use };
}
