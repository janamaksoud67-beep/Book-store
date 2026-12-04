import type { Metadata } from 'next';
import { requireAdminPage } from '@/modules/identity/server';
import { getContentValues } from '@/modules/site/server';
import { ContentEditor } from '@/modules/site/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'محتوى الموقع' };

export default async function ContentPage() {
  await requireAdminPage();
  const values = await getContentValues();
  return (
    <>
      <AdminTop title="محتوى الموقع" />
      <div className="admin-content"><ContentEditor values={values} /></div>
    </>
  );
}
