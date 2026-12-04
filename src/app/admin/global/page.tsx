import type { Metadata } from 'next';
import { requireManagerPage } from '@/modules/identity/server';
import { listGlobalItems } from '@/modules/catalog/server';
import { GlobalPanel } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'كتالوج غلوبال' };

export default async function GlobalPage() {
  await requireManagerPage();
  const items = await listGlobalItems();
  return (
    <>
      <AdminTop title="كتالوج غلوبال (باركود)" />
      <div className="admin-content"><GlobalPanel items={items} /></div>
    </>
  );
}
