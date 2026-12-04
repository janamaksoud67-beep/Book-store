import type { Metadata } from 'next';
import { requireManagerPage } from '@/modules/identity/server';
import { listAudit } from '@/modules/audit/server';
import { storeNamesFor } from '@/modules/catalog/server';
import { AuditList } from '@/modules/audit/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'سجل التعديلات' };

export default async function AuditPage() {
  const u = await requireManagerPage();
  const [entries, storeNames] = await Promise.all([listAudit(u), storeNamesFor(u)]);
  return (
    <>
      <AdminTop title="سجل التعديلات" />
      <div className="admin-content"><AuditList entries={entries} storeNames={storeNames} /></div>
    </>
  );
}
