'use client';
import { createLocalStore } from './local-store';

export interface CartLine { id: string; storeId: string; title: string; price: number | null; image: string; qty: number }

const store = createLocalStore<CartLine[]>('fayhaa_cart_v2', []);

export const useCart = store.use;
export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);

/** Returns false if the cart contains another store's items and the caller must confirm a reset. */
export function addToCart(item: Omit<CartLine, 'qty'>, qty = 1, replaceOtherStore = false): 'added' | 'other-store' {
  const lines = store.get();
  if (lines.length && lines[0].storeId !== item.storeId) {
    if (!replaceOtherStore) return 'other-store';
    store.set([{ ...item, qty: Math.min(99, qty) }]);
    return 'added';
  }
  const ex = lines.find(l => l.id === item.id);
  store.set(ex ? lines.map(l => (l.id === item.id ? { ...l, ...item, qty: Math.min(99, l.qty + qty) } : l)) : [...lines, { ...item, qty: Math.min(99, qty) }]);
  return 'added';
}
export const setQty = (id: string, qty: number) => store.update(ls => ls.map(l => (l.id === id ? { ...l, qty: Math.min(99, qty) } : l)).filter(l => l.qty > 0));
export const clearCart = () => store.set([]);
