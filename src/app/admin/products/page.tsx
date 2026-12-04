import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Store } from 'lucide-react';
import { requireManagerPage } from '@/modules/identity/server';
import { listManagedStores, listStoreProductsAdmin } from '@/modules/catalog/server';
import { ProductsTable } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';
import { Empty } from '@/shared/ui/Empty';

export const metadata: Metadata = { title: 'المنتجات' };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const u = await requireManagerPage();
  const stores = await listManagedStores(u);
  const { store } = await searchParams;
  const current = stores.find(s => s.id === store) ?? stores[0];
  const products = current ? await listStoreProductsAdmin(current.id) : [];
  return (
    <>
      <AdminTop title={current ? `منتجات ${current.name}` : 'المنتجات'} actions={current && <Link className="btn btn--sm" href={`/admin/products/new?store=${current.id}`}><Plus aria-hidden /> منتج</Link>} />
      <div className="admin-content">
        {stores.length > 1 && (
          <nav className="chips" aria-label="اختر المتجر">
            {stores.map(s => <Link key={s.id} href={`/admin/products?store=${s.id}`} className="chip" aria-pressed={s.id === current?.id}>{s.name}</Link>)}
          </nav>
        )}
        {current ? <ProductsTable key={current.id} products={products} canDelete /> : <Empty icon={<Store aria-hidden />} title="لا توجد متاجر لإدارتها" />}
      </div>
    </>
  );
}
