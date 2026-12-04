'use server';

import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { fail, ok, safe, type Result } from '@/shared/lib/result';
import { clientIp, rateLimit } from '@/shared/lib/rate-limit';
import { requireSuperAdmin } from '@/modules/identity/server';

const contact = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).default(''),
  message: z.string().trim().min(3).max(2000),
  website: z.string().max(0).optional(), // honeypot
});

export async function submitContactAction(raw: z.input<typeof contact>): Promise<Result> {
  return safe(async () => {
    const p = contact.safeParse(raw);
    if (!p.success) return fail('تحقق من الاسم والرسالة.');
    if (!(await rateLimit('contact', await clientIp(), 5, '1 h'))) return fail('رسائل كثيرة، حاول لاحقاً.');
    const { website: _hp, ...data } = p.data;
    await adminDb().collection(COL.inbox).add({ ...data, read: false, createdAtMs: Date.now(), createdAt: FieldValue.serverTimestamp() });
    return ok(undefined);
  });
}

export async function setMessageReadAction(id: string, read: boolean): Promise<Result> {
  return safe(async () => {
    await requireSuperAdmin();
    await adminDb().collection(COL.inbox).doc(id).update({ read });
    return ok(undefined);
  });
}

export async function deleteMessageAction(id: string): Promise<Result> {
  return safe(async () => {
    await requireSuperAdmin();
    await adminDb().collection(COL.inbox).doc(id).delete();
    return ok(undefined);
  });
}
