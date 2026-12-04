import 'server-only';
import { unstable_cache } from 'next/cache';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import type { StaffUser } from '@/modules/identity';
import { readAllStores, readProduct, readStore, readStoreProducts } from './repo';
import { toAdminProduct, toAdminStore, toGlobal } from './mappers';
import { TAG } from './tags';

/**
 * Cached back-office reads. Every catalog mutation calls updateTag() on these tags, so edits show at once;
 * the revalidate window only covers writes made outside this app (the legacy site). The cached values are
 * already mapped (images → /api/img URLs), so they stay small even while Firestore still holds base64 images.
 */
const ADMIN_REVALIDATE = 300;
const allStoresAdmin = unstable_cache(async () => (await readAllStores()).map(toAdminStore), ['admin-stores-v1'], { tags: [TAG.stores], revalidate: ADMIN_REVALIDATE });
const storeProductsAdmin = (storeId: string) =>
  unstable_cache(async () => (await readStoreProducts(storeId)).map(toAdminProduct), ['admin-store-products-v1', storeId], {
    tags: [TAG.products, TAG.storeProducts(storeId)], revalidate: ADMIN_REVALIDATE,
  })();

/** Fresh (uncached) reads for the back office. */
export async function listManagedStores(u: StaffUser) {
  const all = await allStoresAdmin();
  return u.isSuperAdmin ? all : all.filter(s => u.ownedStoreIds.includes(s.id));
}

/** Lightweight id→name map of every store this user touches (orders included). */
export async function storeNamesFor(u: StaffUser) {
  const ids = new Set([...u.ownedStoreIds, ...u.pickerStoreIds, ...u.driverStoreIds]);
  const all = await allStoresAdmin();
  return Object.fromEntries(all.filter(s => u.isSuperAdmin || ids.has(s.id)).map(s => [s.id, s.name]));
}

export async function getManagedStore(u: StaffUser, id: string) {
  if (!u.isSuperAdmin && !u.ownedStoreIds.includes(id)) return null;
  const s = await readStore(id);
  return s ? toAdminStore(s) : null;
}

export async function listStoreProductsAdmin(storeId: string) {
  return storeProductsAdmin(storeId);
}

export async function getProductAdmin(u: StaffUser, id: string) {
  const p = await readProduct(id);
  if (!p || (!u.isSuperAdmin && !u.ownedStoreIds.includes(p.storeId))) return null;
  return toAdminProduct(p);
}

export async function listGlobalItems() {
  const snap = await adminDb().collection(COL.global).get();
  return snap.docs.map(d => toGlobal(d)).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

const allStoreCounts = unstable_cache(async () => {
  const db = adminDb();
  const stores = await allStoresAdmin();
  const counts = await Promise.all(stores.map(s => db.collection(COL.products).where('storeId', '==', s.id).count().get()));
  return Object.fromEntries(stores.map((s, i) => [s.id, counts[i].data().count])) as Record<string, number>;
}, ['admin-store-counts-v1'], { tags: [TAG.products, TAG.stores], revalidate: ADMIN_REVALIDATE });

export async function countProductsByStore(onlyIds?: string[]) {
  const all = await allStoreCounts();
  return onlyIds ? Object.fromEntries(onlyIds.map(id => [id, all[id] ?? 0])) : all;
}
