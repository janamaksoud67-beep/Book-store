import 'server-only';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { orderStoreIds, type StaffUser } from '@/modules/identity';
import { toOrder } from './mappers';
import type { Order, TrackedOrder } from '../domain/types';

export const BOARD_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * Orders for the live board: last 14 days, scoped to the user's stores.
 * (The old site downloaded every order ever placed on each page load.)
 */
export async function listBoardOrders(u: StaffUser): Promise<Order[]> {
  const col = adminDb().collection(COL.orders);
  const since = Date.now() - BOARD_WINDOW_MS;
  if (u.isSuperAdmin) {
    const snap = await col.where('createdAtMs', '>=', since).orderBy('createdAtMs', 'desc').limit(1000).get();
    return snap.docs.map(toOrder);
  }
  const ids = orderStoreIds(u);
  const snaps = await Promise.all(ids.map(id => col.where('storeId', '==', id).where('createdAtMs', '>=', since).orderBy('createdAtMs', 'desc').limit(500).get()));
  return snaps.flatMap(s => s.docs.map(toOrder)).sort((a, b) => b.createdAtMs - a.createdAtMs);
}

/** Paginated history (older than the board window or any time), newest first. */
export async function listOrderHistory(u: StaffUser, opts: { before?: number; storeId?: string; limit?: number }) {
  const limit = Math.min(opts.limit ?? 50, 100);
  let q = adminDb().collection(COL.orders) as FirebaseFirestore.Query;
  const allowed = u.isSuperAdmin ? null : orderStoreIds(u);
  const storeId = opts.storeId && (!allowed || allowed.includes(opts.storeId)) ? opts.storeId : allowed?.length === 1 ? allowed[0] : undefined;
  if (storeId) q = q.where('storeId', '==', storeId);
  else if (allowed) q = q.where('storeId', 'in', allowed.slice(0, 30));
  q = q.orderBy('createdAtMs', 'desc');
  if (opts.before) q = q.startAfter(opts.before);
  const snap = await q.limit(limit).get();
  const orders = snap.docs.map(toOrder);
  return { orders, next: orders.length === limit ? orders[orders.length - 1].createdAtMs : null };
}

export async function trackOrders(ids: string[]): Promise<TrackedOrder[]> {
  const clean = [...new Set(ids.filter(id => /^[A-Za-z0-9]{10,40}$/.test(id)))].slice(0, 30);
  if (!clean.length) return [];
  const db = adminDb();
  const docs = await db.getAll(...clean.map(id => db.collection(COL.orders).doc(id)));
  return docs.filter(d => d.exists).map(d => {
    const o = toOrder(d);
    return { id: o.id, storeName: o.storeName, status: o.status, total: o.total, createdAtMs: o.createdAtMs, items: o.items.map(i => ({ title: i.title, qty: i.qty })) };
  });
}
