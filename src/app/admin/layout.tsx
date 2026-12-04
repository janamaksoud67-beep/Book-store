import type { Metadata } from 'next';
import { requireStaffPage, kindOf, KIND_LABEL } from '@/modules/identity/server';
import { countUnread } from '@/modules/inbox/server';
import { navFor } from '@/modules/backoffice';
import { AdminSidebar, AdminTabs } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: { default: 'لوحة الإدارة', template: '%s · إدارة فيحاء' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireStaffPage();
  const unread = u.isSuperAdmin ? await countUnread().catch(() => 0) : 0;
  const items = navFor(u);
  return (
    <div className="admin">
      <AdminSidebar items={items} email={u.email} roleLabel={KIND_LABEL[kindOf(u)]} unread={unread} />
      <div className="admin-main">{children}</div>
      <AdminTabs items={items} unread={unread} />
    </div>
  );
}
