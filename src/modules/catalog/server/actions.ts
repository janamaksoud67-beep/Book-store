'use server';

import { updateTag } from 'next/cache';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { ActionError, fail, ok, safe, type Result } from '@/shared/lib/result';
import { assertPin } from '@/shared/lib/pin';
import { storeImage } from '@/shared/lib/images.server';
import { addMonthsClamped, parseDateInput, toDateInput } from '@/shared/lib/time';
import { normEmail, usd, norm } from '@/shared/lib/text';
import { SITE } from '@/shared/config/site';
import { requireManager, requireStaff, requireStoreManager, requireSuperAdmin } from '@/modules/identity/server';
import { readAuditSnapshot, recordAudit } from '@/modules/audit/server';
import { readProduct, readStore, readStoreProducts } from './repo';
import { toGlobal } from './mappers';
import { TAG } from './tags';
import { globalInput, importRow, productInput, storeInput, type GlobalInput, type ImportRow, type ProductInput, type StoreInput } from './schemas';
import { subFeeOf } from '../domain/subscription';

const stores = () => adminDb().collection(COL.stores);
const products = () => adminDb().collection(COL.products);

function invalidateStores() { updateTag(TAG.stores); }
function invalidateProducts(storeId: string, productId?: string) {
  updateTag(TAG.storeProducts(storeId));
  updateTag(TAG.products);
  if (productId) updateTag(TAG.product(productId));
}

/** Map images coming back from the browser (which only sees /api/img/... aliases) to the stored values. */
function resolveImages(stored: string[], incoming: string[], kind: 'p' | 's', id?: string) {
  return incoming
    .map(src => {
      const m = /^\/api\/img\/([psg])\/([^/]+)\/(\d+)\//.exec(src);
      if (!m) return src;
      return m[1] === kind && decodeURIComponent(m[2]) === id ? stored[Number(m[3])] ?? '' : '';
    })
    .filter(Boolean);
}

/** Snapshots for undo are kept small enough to fit in a Firestore doc. */
function snapshotOf(data: Record<string, unknown>) {
  const json = JSON.stringify(data);
  if (json.length < 700_000) return data;
  return { ...data, images: [], image: '' };
}

/* ───────────────────────── Images ───────────────────────── */

export async function uploadImageAction(form: FormData): Promise<Result<string>> {
  return safe(async () => {
    await requireManager();
    const folder = form.get('folder');
    const f = form.get('file');
    if (!(f instanceof File)) throw new ActionError('لم يتم اختيار صورة.');
    const url = await storeImage(f, folder === 'stores' ? 'stores' : folder === 'global' ? 'global' : 'products');
    return ok(url);
  });
}

/* ───────────────────────── Stores ───────────────────────── */

export async function saveStoreAction(raw: StoreInput): Promise<Result<{ id: string }>> {
  return safe(async () => {
    const parsed = storeInput.safeParse(raw);
    if (!parsed.success) return fail('تحقق من الحقول: ' + parsed.error.issues.map(i => i.path.join('.')).join('، '));
    const v = parsed.data;
    const u = v.id ? await requireStoreManager(v.id) : await requireSuperAdmin();
    const existing = v.id ? await readStore(v.id) : null;
    if (v.id && !existing) throw new ActionError('المتجر غير موجود.');

    const base = {
      name: v.name, type: v.type, meta: v.meta, description: v.description,
      image: resolveImages(existing ? [existing.image] : [], [v.image], 's', v.id)[0] ?? '',
      hidden: v.hidden, statusMode: v.statusMode, openTime: v.openTime, closeTime: v.closeTime,
      defaultDeliveryFee: v.defaultDeliveryFee, deliveryZones: v.deliveryZones,
      pickerEmail: normEmail(v.pickerEmail), driverEmail: normEmail(v.driverEmail),
      theme: v.theme, lang: v.lang, viewSize: v.viewSize, whatsapp: v.whatsapp,
      updatedAt: FieldValue.serverTimestamp(),
    };

    let adminFields = {};
    if (u.isSuperAdmin) {
      const paid = parseDateInput(v.subPaidDate);
      let due = parseDateInput(v.subDueDate);
      if (!due && paid) due = addMonthsClamped(paid, 1);
      adminFields = {
        active: v.active, ownerEmail: normEmail(v.ownerEmail), subEnabled: v.subEnabled, subFee: v.subFee || SITE.defaultSubFee,
        subPaidDate: v.subPaidDate, subPaidDateMs: paid?.getTime() ?? 0,
        subDueDate: v.subDueDate || (due ? toDateInput(due.getTime()) : ''), subDueDateMs: due?.getTime() ?? 0,
        adminOverride: v.adminOverride,
      };
    }

    let id = v.id;
    if (id) {
      await stores().doc(id).update({ ...base, ...adminFields });
      await recordAudit(u, { action: 'update', entityType: 'store', entityId: id, title: v.name, storeId: id });
    } else {
      const ref = await stores().add({ ...base, active: true, ...adminFields, order: Date.now(), createdAt: FieldValue.serverTimestamp() });
      id = ref.id;
      await recordAudit(u, { action: 'create', entityType: 'store', entityId: id, title: v.name, storeId: id });
    }
    invalidateStores();
    return ok({ id });
  });
}

export async function setStoreHiddenAction(storeId: string, hidden: boolean): Promise<Result> {
  return safe(async () => {
    const u = await requireStoreManager(storeId);
    const st = await readStore(storeId);
    if (!st) throw new ActionError('المتجر غير موجود.');
    await stores().doc(storeId).update({ hidden, updatedAt: FieldValue.serverTimestamp() });
    await recordAudit(u, { action: 'update', entityType: 'store', entityId: storeId, title: `${st.name} (${hidden ? 'إخفاء' : 'إظهار'})`, storeId });
    invalidateStores();
    return ok(undefined);
  });
}

export async function renewStoreMonthAction(storeId: string): Promise<Result> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    const st = await readStore(storeId);
    if (!st) throw new ActionError('المتجر غير موجود.');
    const now = new Date(), next = addMonthsClamped(now, 1), fee = subFeeOf(st);
    await stores().doc(storeId).update({
      subEnabled: true, subFee: fee, subPaidDate: toDateInput(now.getTime()), subPaidDateMs: now.getTime(),
      subDueDate: toDateInput(next.getTime()), subDueDateMs: next.getTime(), adminOverride: 'auto', updatedAt: FieldValue.serverTimestamp(),
    });
    await recordAudit(u, { action: 'update', entityType: 'store', entityId: storeId, title: `تجديد اشتراك شهر (${usd(fee)}) لمتجر ${st.name}`, storeId });
    invalidateStores();
    return ok(undefined);
  });
}

export async function setStoreOverrideAction(storeId: string, override: 'auto' | 'force_open' | 'force_closed'): Promise<Result> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    const st = await readStore(storeId);
    if (!st) throw new ActionError('المتجر غير موجود.');
    await stores().doc(storeId).update({ adminOverride: override, updatedAt: FieldValue.serverTimestamp() });
    const label = override === 'force_open' ? 'إجبار الفتح' : override === 'force_closed' ? 'إجبار الإغلاق' : 'تلقائي';
    await recordAudit(u, { action: 'update', entityType: 'store', entityId: storeId, title: `${st.name} (${label})`, storeId });
    invalidateStores();
    return ok(undefined);
  });
}

export async function deleteStoreAction(storeId: string, pin: string): Promise<Result> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    assertPin(pin);
    const db = adminDb();
    const storeDoc = await stores().doc(storeId).get();
    if (!storeDoc.exists) throw new ActionError('المتجر غير موجود.');
    const items = await products().where('storeId', '==', storeId).get();
    const writer = db.bulkWriter();
    items.docs.forEach(d => writer.delete(d.ref));
    writer.delete(storeDoc.ref);
    await writer.close();
    const data = storeDoc.data()!;
    await recordAudit(u, { action: 'delete', entityType: 'store', entityId: storeId, title: String(data.name ?? storeId), storeId, snapshot: snapshotOf(data) });
    await Promise.all(items.docs.map(d => recordAudit(u, { action: 'delete', entityType: 'item', entityId: d.id, title: String(d.get('title') ?? ''), storeId, snapshot: snapshotOf(d.data()) })));
    invalidateStores();
    invalidateProducts(storeId);
    return ok(undefined);
  });
}

/** Owner tells the admin they paid the subscription — audit entry + WhatsApp message link. */
export async function notifySubscriptionPaidAction(storeId: string): Promise<Result<string>> {
  return safe(async () => {
    const u = await requireStoreManager(storeId);
    const st = await readStore(storeId);
    if (!st) throw new ActionError('المتجر غير موجود.');
    const fee = subFeeOf(st);
    await recordAudit(u, { action: 'update', entityType: 'message', entityId: `pay_${Date.now()}`, title: `إشعار تحويل اشتراك ${usd(fee)} عبر Wish Money لمتجر ${st.name}`, storeId });
    const msg = `مرحباً الإدارة، تم تحويل اشتراك متجر (${st.name}) بقيمة ${usd(fee)} عبر Wish Money إلى الرقم ${SITE.wishMoneyPhone}.\nتاريخ الدفع: ${new Date().toLocaleDateString('ar-LB')}`;
    return ok(`https://wa.me/961${SITE.wishMoneyPhone}?text=${encodeURIComponent(msg)}`);
  });
}

/* ───────────────────────── Products ───────────────────────── */

export async function saveProductAction(raw: ProductInput): Promise<Result<{ id: string }>> {
  return safe(async () => {
    const parsed = productInput.safeParse(raw);
    if (!parsed.success) return fail('تحقق من الحقول: ' + parsed.error.issues.map(i => i.path.join('.')).join('، '));
    const v = parsed.data;
    const u = await requireStoreManager(v.storeId);
    const existing = v.id ? await readProduct(v.id) : null;
    if (v.id && (!existing || (!u.isSuperAdmin && !u.ownedStoreIds.includes(existing.storeId)))) throw new ActionError('المنتج غير موجود.');
    const data = {
      storeId: v.storeId, barcode: v.barcode, category: v.category || 'عام', title: v.title, author: v.author, description: v.description,
      price: v.price, oldPrice: v.oldPrice, available: v.available, isNew: v.isNew,
      images: resolveImages(existing?.images ?? [], v.images, 'p', v.id), updatedAt: FieldValue.serverTimestamp(),
    };
    let id = v.id;
    if (id) {
      await products().doc(id).update(data);
      await recordAudit(u, { action: 'update', entityType: 'item', entityId: id, title: v.title, storeId: v.storeId });
      if (existing && existing.storeId !== v.storeId) invalidateProducts(existing.storeId);
    } else {
      const ref = await products().add({ ...data, order: Date.now(), createdAt: FieldValue.serverTimestamp() });
      id = ref.id;
      await recordAudit(u, { action: 'create', entityType: 'item', entityId: id, title: v.title, storeId: v.storeId });
    }
    invalidateProducts(v.storeId, id);
    return ok({ id });
  });
}

export async function setProductAvailableAction(productId: string, available: boolean): Promise<Result> {
  return safe(async () => {
    const p = await readProduct(productId);
    if (!p) throw new ActionError('المنتج غير موجود.');
    const u = await requireStoreManager(p.storeId);
    await products().doc(productId).update({ available, updatedAt: FieldValue.serverTimestamp() });
    await recordAudit(u, { action: 'update', entityType: 'item', entityId: productId, title: `${p.title} (${available ? 'متوفر' : 'غير متوفر'})`, storeId: p.storeId });
    invalidateProducts(p.storeId, productId);
    return ok(undefined);
  });
}

export async function deleteProductAction(productId: string, pin: string): Promise<Result> {
  return safe(async () => {
    const doc = await products().doc(productId).get();
    if (!doc.exists) throw new ActionError('المنتج غير موجود.');
    const storeId = String(doc.get('storeId') ?? '');
    const u = await requireStoreManager(storeId);
    assertPin(pin);
    await doc.ref.delete();
    await recordAudit(u, { action: 'delete', entityType: 'item', entityId: productId, title: String(doc.get('title') ?? ''), storeId, snapshot: snapshotOf(doc.data()!) });
    invalidateProducts(storeId, productId);
    return ok(undefined);
  });
}

/* ───────────────────────── Excel import / export ───────────────────────── */

export async function importProductsAction(storeId: string, rows: ImportRow[], mode: 'add' | 'replace', pin?: string): Promise<Result<{ count: number }>> {
  return safe(async () => {
    const u = await requireStoreManager(storeId);
    if (!Array.isArray(rows) || !rows.length) throw new ActionError('لا توجد صفوف صالحة.');
    if (rows.length > 3000) throw new ActionError('الحد الأقصى 3000 منتج في الملف الواحد.');
    if (mode === 'replace') {
      if (!u.isSuperAdmin) throw new ActionError('استبدال كل المنتجات متاح للمدير العام فقط.');
      assertPin(pin);
    }
    const valid = rows.map(r => importRow.safeParse(r)).filter(r => r.success).map(r => r.data!);
    if (!valid.length) throw new ActionError('لا توجد صفوف صالحة.');
    const st = await readStore(storeId);
    if (!st) throw new ActionError('المتجر غير موجود.');

    const db = adminDb();
    const writer = db.bulkWriter();
    if (mode === 'replace') (await products().where('storeId', '==', storeId).select().get()).docs.forEach(d => writer.delete(d.ref));
    const now = Date.now();
    valid.forEach((r, i) => writer.set(products().doc(), { ...r, storeId, order: now - i, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }));
    await writer.close();
    await recordAudit(u, { action: 'create', entityType: 'item', entityId: storeId, title: `استيراد Excel (${valid.length} منتج${mode === 'replace' ? '، استبدال' : ''}) في ${st.name}`, storeId });
    invalidateProducts(storeId);
    return ok({ count: valid.length });
  });
}

export async function exportProductsAction(storeId: string): Promise<Result<(string | number)[][]>> {
  return safe(async () => {
    await requireStoreManager(storeId);
    const list = await readStoreProducts(storeId);
    return ok(list.map(b => [
      b.category, b.title, b.author, b.description, b.price ?? '', b.oldPrice || '', b.available ? 'نعم' : 'لا', b.isNew ? 'نعم' : 'لا',
      /^https?:/.test(b.images[0] ?? '') ? b.images[0] : '', b.barcode,
    ]));
  });
}

/* ───────────────────────── Global catalogue (barcodes) ───────────────────────── */

export async function saveGlobalItemAction(raw: GlobalInput): Promise<Result<{ id: string }>> {
  return safe(async () => {
    const u = await requireManager();
    const parsed = globalInput.safeParse(raw);
    if (!parsed.success) return fail('تحقق من الحقول.');
    const v = parsed.data;
    const col = adminDb().collection(COL.global);
    let id = v.id;
    let existingImage = '';
    if (!id) {
      const dup = await col.where('code', '==', v.code).limit(1).get();
      if (!dup.empty) id = dup.docs[0].id;
    }
    if (id) existingImage = String((await col.doc(id).get()).get('image') ?? '');
    id ||= `glb_${v.code.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || 'item'}_${Date.now().toString(36)}`;
    const image = v.image.startsWith('/api/img/g/') ? existingImage : v.image;
    await col.doc(id).set({ id, code: v.code, category: v.category || 'عام', title: v.title, author: v.author, description: v.description, price: v.price, image, updatedAtMs: Date.now(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await recordAudit(u, { action: v.id ? 'update' : 'create', entityType: 'global', entityId: id, title: `${v.title} (${v.code})` });
    return ok({ id });
  });
}

export async function deleteGlobalItemAction(id: string): Promise<Result> {
  return safe(async () => {
    const u = await requireManager();
    const ref = adminDb().collection(COL.global).doc(id);
    const doc = await ref.get();
    if (!doc.exists) throw new ActionError('العنصر غير موجود.');
    await ref.delete();
    await recordAudit(u, { action: 'delete', entityType: 'global', entityId: id, title: String(doc.get('title') ?? id) });
    return ok(undefined);
  });
}

export async function lookupGlobalAction(code: string) {
  return safe(async () => {
    await requireManager();
    const q = String(code ?? '').trim();
    if (!q) return ok(null);
    const col = adminDb().collection(COL.global);
    const hit = (await col.where('code', '==', q).limit(1).get()).docs[0];
    if (hit) return ok(toGlobal(hit));
    // fallback: case/diacritic-insensitive match on code or title
    const all = await col.get();
    const nq = norm(q);
    const found = all.docs.find(d => norm(d.get('code')) === nq || norm(d.get('title')) === nq);
    return ok(found ? toGlobal(found) : null);
  });
}

/* ───────────────────────── Restore from audit ───────────────────────── */

export async function restoreFromAuditAction(auditId: string): Promise<Result> {
  return safe(async () => {
    const u = await requireStaff();
    const log = await readAuditSnapshot(auditId);
    if (!log?.snapshot) throw new ActionError('لا توجد نسخة محفوظة لهذا السجل.');
    const { id: _ignored, ...data } = log.snapshot as Record<string, unknown> & { id?: string };
    if (log.entityType === 'item') {
      if (!u.isSuperAdmin && !u.ownedStoreIds.includes(log.storeId)) throw new ActionError('لا تملك صلاحية استعادة هذا المنتج.');
      await products().doc(log.entityId).set({ ...data, updatedAt: FieldValue.serverTimestamp() });
      invalidateProducts(String(data.storeId ?? log.storeId), log.entityId);
    } else if (log.entityType === 'store') {
      if (!u.isSuperAdmin) throw new ActionError('استعادة المتاجر متاحة للمدير العام فقط.');
      await stores().doc(log.entityId).set({ ...data, updatedAt: FieldValue.serverTimestamp() });
      invalidateStores();
    } else throw new ActionError('لا يمكن استعادة هذا النوع.');
    await recordAudit(u, { action: 'restore', entityType: log.entityType, entityId: log.entityId, title: log.title, storeId: log.storeId });
    return ok(undefined);
  });
}
