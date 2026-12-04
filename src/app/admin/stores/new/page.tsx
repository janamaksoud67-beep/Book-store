import type { Metadata } from 'next';
import { requireAdminPage } from '@/modules/identity/server';
import { StoreForm } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'متجر جديد' };

export default async function NewStorePage() {
  await requireAdminPage();
  return (
    <>
      <AdminTop title="متجر جديد" back="/admin/stores" />
      <div className="admin-content"><StoreForm store={null} isSuperAdmin /></div>
    </>
  );
}
