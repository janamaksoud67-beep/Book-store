import type { Metadata } from 'next';
import { requireManagerPage } from '@/modules/identity/server';
import { listManagedStores } from '@/modules/catalog/server';
import { ImportPanel } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'استيراد / تصدير' };

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const u = await requireManagerPage();
  const [stores, { store }] = await Promise.all([listManagedStores(u), searchParams]);
  const list = stores.map(s => ({ id: s.id, name: s.name }));
  return (
    <>
      <AdminTop title="استيراد / تصدير Excel" />
      <div className="admin-content"><ImportPanel stores={list} defaultStoreId={list.find(s => s.id === store)?.id ?? list[0]?.id ?? ''} isSuperAdmin={u.isSuperAdmin} /></div>
    </>
  );
}
