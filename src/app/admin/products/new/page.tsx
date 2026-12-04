import type { Metadata } from 'next';
import { requireManagerPage } from '@/modules/identity/server';
import { ProductForm } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';
import { storesWithCategories } from '../_shared';

export const metadata: Metadata = { title: 'منتج جديد' };

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const u = await requireManagerPage();
  const [{ stores, categories }, { store }] = await Promise.all([storesWithCategories(u), searchParams]);
  const def = stores.find(s => s.id === store)?.id ?? stores[0]?.id ?? '';
  return (
    <>
      <AdminTop title="منتج جديد" back={`/admin/products?store=${def}`} />
      <div className="admin-content"><ProductForm product={null} stores={stores} categories={categories} defaultStoreId={def} isSuperAdmin={u.isSuperAdmin} /></div>
    </>
  );
}
