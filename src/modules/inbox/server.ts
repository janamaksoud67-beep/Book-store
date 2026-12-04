import 'server-only';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import type { InboxMessage } from './types';

export type { InboxMessage };

export async function listInbox(limit = 200): Promise<InboxMessage[]> {
  const snap = await adminDb().collection(COL.inbox).orderBy('createdAtMs', 'desc').limit(limit).get();
  return snap.docs.map(d => ({
    id: d.id, name: String(d.get('name') ?? ''), phone: String(d.get('phone') ?? ''), message: String(d.get('message') ?? ''),
    createdAtMs: Number(d.get('createdAtMs')) || 0, read: !!d.get('read'),
  }));
}

export async function countUnread() {
  const c = await adminDb().collection(COL.inbox).where('read', '==', false).count().get();
  return c.data().count;
}
