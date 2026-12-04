import 'server-only';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { orderStoreIds, type StaffUser } from '@/modules/identity';
import { toOrder } from './mappers';
import type { Order, TrackedOrder } from '../domain/types';

export const BOARD_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

/*
 * Every query here runs on Firestore's automatic single-field indexes only (no composite index needed:
 * the project stays on the free plan and its indexes are not managed by this app). Where a store filter
 * and date ordering would need a composite index, the store filter or the ordering is applied in memory.
 */

/**
 * Orders for the live board: last 14 days, scoped to the user's stores.
 * (The old site downloaded every order ever placed on each page load.)
 */
export async function listBoardOrders(u: StaffUser): Promise<Order[]> {
  const col = adminDb().collection(COL.orders);
  const since = Date.now() - BOARD_WINDOW_MS;
  const snap = await col.where('createdAtMs', '>=', since).orderBy('createdAtMs', 'desc').limit(2000).get();
  const orders = snap.docs.map(toOrder);
  if (u.isSuperAdmin) return orders;
  const ids = new Set(orderStoreIds(u));
  return orders.filter(o => ids.has(o.storeId));
}

/** Paginated history (any time), newest first. `before` is the createdAtMs cursor of the last row shown. */
export async function listOrderHistory(u: StaffUser, opts: { before?: number; storeId?: string; limit?: number }) {
  const limit = Math.min(opts.limit ?? 50, 100);
  const col = adminDb().collection(COL.orders);
  const allowed = u.isSuperAdmin ? null : orderStoreIds(u);
  const storeId = opts.storeId && (!allowed || allowed.includes(opts.storeId)) ? opts.storeId : allowed?.length === 1 ? allowed[0] : undefined;

  if (!storeId && !allowed) {
    // Super admin, all stores: ordered + cursor-paginated by Firestore (single-field index).
    let q = col.orderBy('createdAtMs', 'desc');
    if (opts.before) q = q.startAfter(opts.before);
    const orders = (await q.limit(limit).get()).docs.map(toOrder);
    return { orders, next: orders.length === limit ? orders[orders.length - 1].createdAtMs : null };
  }

  // Store-scoped: equality filter only, then order + page in memory.
  const snap = storeId
    ? await col.where('storeId', '==', storeId).get()
    : await col.where('storeId', 'in', allowed!.slice(0, 30)).get();
  const sorted = snap.docs.map(toOrder).sort((a, b) => b.createdAtMs - a.createdAtMs);
  const rest = opts.before ? sorted.filter(o => o.createdAtMs < opts.before!) : sorted;
  const orders = rest.slice(0, limit);
  return { orders, next: rest.length > limit ? orders[orders.length - 1].createdAtMs : null };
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
