import 'server-only';
import type { StaffUser } from '@/modules/identity/server';
import { listManagedStores, listStoreProductsAdmin } from '@/modules/catalog/server';

/** Stores the user manages + their categories (for the product form's suggestions). */
export async function storesWithCategories(u: StaffUser) {
  const stores = await listManagedStores(u);
  const lists = await Promise.all(stores.map(s => listStoreProductsAdmin(s.id)));
  const categories = Object.fromEntries(stores.map((s, i) => [s.id, [...new Set(lists[i].map(p => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'))]));
  return { stores: stores.map(s => ({ id: s.id, name: s.name })), categories };
}
