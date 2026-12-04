import 'server-only';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { byOrderDesc, toProduct, toStore } from './mappers';

export async function readAllStores() {
  const snap = await adminDb().collection(COL.stores).get();
  return snap.docs.map(toStore).sort(byOrderDesc);
}

export async function readStore(id: string) {
  const doc = await adminDb().collection(COL.stores).doc(id).get();
  return doc.exists ? toStore(doc) : null;
}

export async function readStoreProducts(storeId: string) {
  const snap = await adminDb().collection(COL.products).where('storeId', '==', storeId).get();
  return snap.docs.map(toProduct).sort(byOrderDesc);
}

export async function readAllProducts() {
  const snap = await adminDb().collection(COL.products).get();
  return snap.docs.map(toProduct).sort(byOrderDesc);
}

export async function readProduct(id: string) {
  const doc = await adminDb().collection(COL.products).doc(id).get();
  return doc.exists ? toProduct(doc) : null;
}

export async function readProducts(ids: string[]) {
  if (!ids.length) return [];
  const db = adminDb();
  const docs = await db.getAll(...ids.map(id => db.collection(COL.products).doc(id)));
  return docs.filter(d => d.exists).map(toProduct);
}
