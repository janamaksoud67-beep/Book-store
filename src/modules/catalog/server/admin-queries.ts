import 'server-only';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import type { StaffUser } from '@/modules/identity';
import { readAllStores, readProduct, readStore, readStoreProducts } from './repo';
import { toAdminProduct, toAdminStore, toGlobal } from './mappers';

/** Fresh (uncached) reads for the back office. */
export async function listManagedStores(u: StaffUser) {
  const all = await readAllStores();
  return (u.isSuperAdmin ? all : all.filter(s => u.ownedStoreIds.includes(s.id))).map(toAdminStore);
}

/** Lightweight id→name map of every store this user touches (orders included). */
export async function storeNamesFor(u: StaffUser) {
  const ids = new Set([...u.ownedStoreIds, ...u.pickerStoreIds, ...u.driverStoreIds]);
  const all = await readAllStores();
  return Object.fromEntries(all.filter(s => u.isSuperAdmin || ids.has(s.id)).map(s => [s.id, s.name]));
}

export async function getManagedStore(u: StaffUser, id: string) {
  if (!u.isSuperAdmin && !u.ownedStoreIds.includes(id)) return null;
  const s = await readStore(id);
  return s ? toAdminStore(s) : null;
}

export async function listStoreProductsAdmin(storeId: string) {
  return (await readStoreProducts(storeId)).map(toAdminProduct);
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

export async function countProductsByStore(onlyIds?: string[]) {
  const db = adminDb();
  const stores = (await readAllStores()).filter(s => !onlyIds || onlyIds.includes(s.id));
  const counts = await Promise.all(stores.map(s => db.collection(COL.products).where('storeId', '==', s.id).count().get()));
  return Object.fromEntries(stores.map((s, i) => [s.id, counts[i].data().count]));
}
