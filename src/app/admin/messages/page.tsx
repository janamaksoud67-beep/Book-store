import type { Metadata } from 'next';
import { requireAdminPage } from '@/modules/identity/server';
import { listInbox } from '@/modules/inbox/server';
import { MessagesList } from '@/modules/inbox/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'الرسائل' };

export default async function MessagesPage() {
  await requireAdminPage();
  const messages = await listInbox();
  return (
    <>
      <AdminTop title="رسائل تواصل معنا" />
      <div className="admin-content"><MessagesList messages={messages} /></div>
    </>
  );
}
