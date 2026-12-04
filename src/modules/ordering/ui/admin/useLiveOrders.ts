'use client';
import { useEffect, useRef, useState } from 'react';
import { clientApp } from '@/shared/firebase/client';
import { parseOrder } from '../../domain/parse';
import type { Order } from '../../domain/types';

const WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    o.start(); o.stop(ctx.currentTime + 0.5);
  } catch { /* autoplay blocked until user interacts */ }
}

/**
 * Realtime order feed. Auth.js remains the session authority; the server mints a scoped Firebase
 * custom token (/api/firebase-token) and Firestore rules restrict reads to the user's stores.
 * Falls back to server-rendered data (refreshed by the caller) if realtime is unavailable.
 */
export function useLiveOrders(initial: Order[], scope: { all: boolean; storeIds: string[] }, onNew: () => void) {
  const [orders, setOrders] = useState(initial);
  const [live, setLive] = useState(false);
  const onNewRef = useRef(onNew);
  useEffect(() => { onNewRef.current = onNew; });
  const scopeKey = scope.all ? '*' : scope.storeIds.join(',');

  // New server data (router.refresh) replaces the list unless the realtime feed owns it.
  const [seenInitial, setSeenInitial] = useState(initial);
  if (seenInitial !== initial) {
    setSeenInitial(initial);
    if (!live) setOrders(initial);
  }

  useEffect(() => {
    let cancelled = false;
    const unsubs: (() => void)[] = [];
    const baseTitle = document.title;
    const onFocus = () => { document.title = baseTitle; };
    window.addEventListener('focus', onFocus);

    (async () => {
      try {
        const res = await fetch('/api/firebase-token', { method: 'POST' });
        if (!res.ok) return;
        const { token } = await res.json();
        const [{ getAuth, signInWithCustomToken }, fs] = await Promise.all([import('firebase/auth'), import('firebase/firestore')]);
        const app = clientApp();
        await signInWithCustomToken(getAuth(app), token);
        if (cancelled) return;
        const db = fs.getFirestore(app);
        const since = Date.now() - WINDOW_MS;
        const col = fs.collection(db, 'bs_orders');
        const queries = scopeKey === '*'
          ? [fs.query(col, fs.where('createdAtMs', '>=', since), fs.orderBy('createdAtMs', 'desc'), fs.limit(1000))]
          // Equality-only per store (no composite index on the project); the 14-day window is applied below.
          : scopeKey.split(',').filter(Boolean).map(id => fs.query(col, fs.where('storeId', '==', id)));
        const buckets = new Map<number, Order[]>();
        queries.forEach((q, i) => {
          let first = true;
          unsubs.push(fs.onSnapshot(q, snap => {
            buckets.set(i, snap.docs.map(d => parseOrder(d.id, d.data())).filter(o => o.createdAtMs >= since));
            const merged = [...buckets.values()].flat().sort((a, b) => b.createdAtMs - a.createdAtMs);
            setOrders(merged);
            setLive(true);
            if (!first && snap.docChanges().some(c => c.type === 'added' && !c.doc.metadata.hasPendingWrites && Number(c.doc.get('createdAtMs')) >= since)) {
              beep(); navigator.vibrate?.([120, 60, 120]);
              if (document.hidden) document.title = '🔔 ' + baseTitle;
              onNewRef.current();
            }
            first = false;
          }, () => setLive(false)));
        });
      } catch {
        setLive(false);
      }
    })();

    return () => { cancelled = true; unsubs.forEach(u => u()); window.removeEventListener('focus', onFocus); };
  }, [scopeKey]);

  return { orders, live };
}
