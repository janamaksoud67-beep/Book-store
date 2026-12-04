import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireManagerPage } from '@/modules/identity/server';
import { countProductsByStore, listManagedStores } from '@/modules/catalog/server';
import { StoresList } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'المتاجر' };

export default async function StoresPage() {
  const u = await requireManagerPage();
  const [stores, counts] = await Promise.all([listManagedStores(u), countProductsByStore(u.isSuperAdmin ? undefined : u.ownedStoreIds)]);
  return (
    <>
      <AdminTop title="المتاجر" actions={u.isSuperAdmin && <Link className="btn btn--sm" href="/admin/stores/new"><Plus aria-hidden /> متجر جديد</Link>} />
      <div className="admin-content"><StoresList stores={stores} counts={counts} isSuperAdmin={u.isSuperAdmin} /></div>
    </>
  );
}
