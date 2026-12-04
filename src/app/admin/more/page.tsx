import type { Metadata } from 'next';
import { requireStaffPage, kindOf, KIND_LABEL } from '@/modules/identity/server';
import { countUnread } from '@/modules/inbox/server';
import { navFor } from '@/modules/backoffice';
import { AdminTop, MoreMenu } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'المزيد' };

export default async function MorePage() {
  const u = await requireStaffPage();
  const unread = u.isSuperAdmin ? await countUnread().catch(() => 0) : 0;
  return (
    <>
      <AdminTop title="المزيد" />
      <div className="admin-content"><MoreMenu items={navFor(u)} email={u.email} roleLabel={KIND_LABEL[kindOf(u)]} unread={unread} /></div>
    </>
  );
}
