import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Store } from 'lucide-react';
import { requireManagerPage } from '@/modules/identity/server';
import { countProductsByStore, listManagedStores, listStoreProductsAdmin } from '@/modules/catalog/server';
import { ProductsTable } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';
import { Empty } from '@/shared/ui/Empty';

export const metadata: Metadata = { title: 'المنتجات' };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const u = await requireManagerPage();
  const [managed, { store }] = await Promise.all([listManagedStores(u), searchParams]);
  const counts = await countProductsByStore(managed.map(s => s.id));
  const live = (s: (typeof managed)[number]) => s.active && !s.hidden;
  // Visible stores first, then hidden/inactive ones; default to the first visible store that has products.
  const stores = [...managed].sort((a, b) => Number(live(b)) - Number(live(a)));
  const current = stores.find(s => s.id === store)
    ?? stores.find(s => live(s) && counts[s.id] > 0) ?? stores.find(s => counts[s.id] > 0) ?? stores[0];
  const products = current ? await listStoreProductsAdmin(current.id) : [];
  return (
    <>
      <AdminTop title={current ? `منتجات ${current.name}` : 'المنتجات'} actions={current && <Link className="btn btn--sm" href={`/admin/products/new?store=${current.id}`}><Plus aria-hidden /> منتج</Link>} />
      <div className="admin-content">
        {stores.length > 1 && (
          <nav className="chips" aria-label="اختر المتجر">
            {stores.map(s => (
              <Link key={s.id} href={`/admin/products?store=${s.id}`} className={`chip${live(s) ? '' : ' chip--off'}`} aria-pressed={s.id === current?.id} title={live(s) ? undefined : 'متجر مخفي أو غير مفعّل'}>
                {s.name} <span className="num chip-count">{counts[s.id] ?? 0}</span>{!live(s) && <span className="chip-flag">مخفي</span>}
              </Link>
            ))}
          </nav>
        )}
        {current ? <ProductsTable key={current.id} products={products} canDelete /> : <Empty icon={<Store aria-hidden />} title="لا توجد متاجر لإدارتها" />}
      </div>
    </>
  );
}
