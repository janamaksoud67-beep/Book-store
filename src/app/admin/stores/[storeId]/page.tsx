import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireManagerPage } from '@/modules/identity/server';
import { getManagedStore } from '@/modules/catalog/server';
import { StoreForm } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'إعدادات المتجر' };

export default async function EditStorePage({ params }: { params: Promise<{ storeId: string }> }) {
  const u = await requireManagerPage();
  const store = await getManagedStore(u, (await params).storeId);
  if (!store) notFound();
  return (
    <>
      <AdminTop title={store.name} back="/admin/stores" />
      <div className="admin-content"><StoreForm store={store} isSuperAdmin={u.isSuperAdmin} /></div>
    </>
  );
}
