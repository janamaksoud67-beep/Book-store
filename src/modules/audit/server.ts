import 'server-only';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { kindOf, KIND_LABEL, type StaffUser } from '@/modules/identity';
import type { AuditAction, AuditEntity, AuditEntry } from './types';

export * from './types';

/** Writes an audit entry server-side; the actor comes from the verified session, not the client. */
export async function recordAudit(
  actor: StaffUser | null,
  e: { action: AuditAction; entityType: AuditEntity; entityId: string; title: string; storeId?: string; snapshot?: Record<string, unknown> | null },
) {
  try {
    const ts = Date.now();
    const id = `aud_${ts}_${Math.random().toString(36).slice(2, 8)}`;
    await adminDb().collection(COL.audit).doc(id).set({
      id, action: e.action, entityType: e.entityType, entityId: e.entityId, title: e.title.slice(0, 300),
      storeId: e.storeId ?? '', actor: actor ? `${KIND_LABEL[kindOf(actor)]} (${actor.email})` : 'زائر', actorUid: actor?.uid ?? '',
      ts, snapshot: e.snapshot ?? null, createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('[audit] failed', err); // auditing must never break the main action
  }
}

export async function listAudit(actor: StaffUser, limit = 200): Promise<AuditEntry[]> {
  const snap = await adminDb().collection(COL.audit).orderBy('ts', 'desc').limit(limit).get();
  return snap.docs
    .map(d => {
      const x = d.data();
      return {
        id: d.id, action: x.action, entityType: x.entityType, entityId: String(x.entityId ?? ''), title: String(x.title ?? ''),
        storeId: String(x.storeId ?? ''), actor: String(x.actor ?? ''), actorUid: String(x.actorUid ?? ''), ts: Number(x.ts) || 0,
        hasSnapshot: !!x.snapshot,
      } as AuditEntry;
    })
    .filter(x => actor.isSuperAdmin || (x.storeId && actor.ownedStoreIds.includes(x.storeId)));
}

export async function readAuditSnapshot(id: string) {
  const doc = await adminDb().collection(COL.audit).doc(id).get();
  if (!doc.exists) return null;
  const x = doc.data()!;
  return { entityType: x.entityType as AuditEntity, entityId: String(x.entityId ?? ''), storeId: String(x.storeId ?? ''), title: String(x.title ?? ''), snapshot: x.snapshot as Record<string, unknown> | null };
}
