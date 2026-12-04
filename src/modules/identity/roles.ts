import 'server-only';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { adminUids } from '@/shared/config/env';
import { normEmail } from '@/shared/lib/text';
import type { StaffRoles } from './types';

/** Roles come from the store documents (ownerEmail / pickerEmail / driverEmail), resolved server-side. */
export async function resolveRoles(uid: string, email: string): Promise<StaffRoles> {
  const em = normEmail(email);
  const col = adminDb().collection(COL.stores);
  const [own, pick, drive] = em
    ? await Promise.all([
        col.where('ownerEmail', '==', em).select().get(),
        col.where('pickerEmail', '==', em).select().get(),
        col.where('driverEmail', '==', em).select().get(),
      ])
    : [null, null, null];
  return {
    isSuperAdmin: adminUids().includes(uid),
    ownedStoreIds: own?.docs.map(d => d.id) ?? [],
    pickerStoreIds: pick?.docs.map(d => d.id) ?? [],
    driverStoreIds: drive?.docs.map(d => d.id) ?? [],
  };
}
