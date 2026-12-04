'use server';

import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { ActionError, fail, ok, safe, type Result } from '@/shared/lib/result';
import { clientIp, rateLimit } from '@/shared/lib/rate-limit';
import { assertPin } from '@/shared/lib/pin';
import { mapsUrl, shortId, waNumber } from '@/shared/lib/text';
import { SITE } from '@/shared/config/site';
import { t } from '@/shared/i18n/dict';
import { readProductsFresh, readStoreFresh, toPublicStore } from '@/modules/catalog/server';
import { deliveryFeeFor, storeStatus } from '@/modules/catalog';
import { canSeeOrdersOf, requireStaff, requireSuperAdmin } from '@/modules/identity/server';
import { recordAudit } from '@/modules/audit/server';
import { placeOrderInput, type PlaceOrderInput } from './schemas';
import { listOrderHistory } from './queries';
import { allowedNext } from '../domain/status';
import { ALL_STATUSES, STATUS, type OrderItem, type OrderStatus } from '../domain/types';
import { orderWhatsappText } from '../domain/whatsapp';

export interface PlacedOrder { id: string; shortId: string; storeName: string; total: number; createdAtMs: number; items: { title: string; qty: number }[]; whatsappUrl: string | null }

/**
 * Public checkout. Prices, availability, delivery fee and opening hours are re-validated
 * on the server — the client only sends product ids and quantities.
 */
export async function placeOrderAction(raw: PlaceOrderInput, lang: 'ar' | 'en' = 'ar'): Promise<Result<PlacedOrder>> {
  return safe(async () => {
    const d = t(lang);
    const parsed = placeOrderInput.safeParse(raw);
    if (!parsed.success) return fail(lang === 'en' ? 'Please check your name, phone and address.' : 'تحقق من الاسم ورقم الهاتف والعنوان.');
    const v = parsed.data;
    if (!v.area && !v.location) return fail(lang === 'en' ? 'Please add your address or location.' : 'أضف عنوانك أو حدد موقعك.');

    const ip = await clientIp();
    if (!(await rateLimit('order', ip, 6, '10 m'))) return fail(lang === 'en' ? 'Too many orders, please wait a few minutes.' : 'طلبات كثيرة، انتظر بضع دقائق وحاول مجدداً.');

    const store = await readStoreFresh(v.storeId);
    if (!store || !store.active || store.hidden) throw new ActionError(d.storeNotOpen);
    const pub = toPublicStore(store);
    if (!storeStatus(pub).canOrder) throw new ActionError(d.storeNotOpen);

    const qtyById = new Map<string, number>();
    v.items.forEach(i => qtyById.set(i.id, Math.min(99, (qtyById.get(i.id) ?? 0) + i.qty)));
    const products = await readProductsFresh([...qtyById.keys()]);
    const valid = products.filter(p => p.storeId === store.id && p.available);
    if (!valid.length) throw new ActionError(lang === 'en' ? 'These items are no longer available.' : 'هذه المنتجات لم تعد متوفرة.');

    let subtotal = 0, pendingCount = 0;
    const items: OrderItem[] = valid.map(p => {
      const qty = qtyById.get(p.id)!;
      if (p.price == null) pendingCount += qty; else subtotal += p.price * qty;
      return { itemId: p.id, title: p.title, category: p.category, storeId: store.id, storeName: store.name, qty, price: p.price } as OrderItem;
    });
    subtotal = Math.round(subtotal * 100) / 100;
    const deliveryFee = deliveryFeeFor(store, v.area);
    const total = Math.round((subtotal + deliveryFee) * 100) / 100;
    const now = Date.now();

    const ref = adminDb().collection(COL.orders).doc();
    await ref.set({
      storeId: store.id, storeName: store.name, source: v.channel === 'wa' ? 'whatsapp' : 'app',
      customerName: v.name, customerPhone: v.phone, customerArea: v.area, note: v.note,
      ...(v.location ? { location: v.location, mapsUrl: mapsUrl(v.location) } : {}),
      items, subtotal, deliveryFee, total, pendingCount, status: STATUS.new, createdAtMs: now, createdAt: FieldValue.serverTimestamp(),
    });

    const sid = shortId(ref.id);
    const wa = waNumber(store.whatsapp || SITE.adminWhatsapp);
    const whatsappUrl = v.channel === 'wa' && wa
      ? `https://wa.me/${wa}?text=${encodeURIComponent(orderWhatsappText(d, { storeName: store.name, shortId: sid, items, subtotal, deliveryFee, total, pendingCount, name: v.name, phone: v.phone, area: v.area, note: v.note, location: v.location }))}`
      : null;
    return ok({ id: ref.id, shortId: sid, storeName: store.name, total, createdAtMs: now, items: items.map(i => ({ title: i.title, qty: i.qty })), whatsappUrl });
  });
}

export async function updateOrderStatusAction(orderId: string, next: OrderStatus): Promise<Result> {
  return safe(async () => {
    const u = await requireStaff();
    if (!ALL_STATUSES.includes(next)) throw new ActionError('حالة غير صالحة.');
    const ref = adminDb().collection(COL.orders).doc(orderId);
    await adminDb().runTransaction(async tx => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw new ActionError('الطلب غير موجود.');
      const storeId = String(doc.get('storeId') ?? '');
      if (!canSeeOrdersOf(u, storeId)) throw new ActionError('لا تملك صلاحية على هذا الطلب.');
      const kind = u.isSuperAdmin || u.ownedStoreIds.includes(storeId) ? (u.isSuperAdmin ? 'admin' : 'owner') : u.pickerStoreIds.includes(storeId) ? 'picker' : 'driver';
      const from = (doc.get('status') || STATUS.new) as OrderStatus;
      if (!allowedNext(kind, from).includes(next)) throw new ActionError('لا يمكن نقل الطلب إلى هذه المرحلة.');
      const now = Date.now();
      tx.update(ref, { status: next, statusAtMs: now, ...(next === STATUS.done ? { deliveredAtMs: now } : {}) });
    });
    await recordAudit(u, { action: 'update', entityType: 'order', entityId: orderId, title: `طلب #${shortId(orderId)} → ${next}` });
    return ok(undefined);
  });
}

export async function deleteOrderAction(orderId: string, pin: string): Promise<Result> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    assertPin(pin);
    const ref = adminDb().collection(COL.orders).doc(orderId);
    const doc = await ref.get();
    if (!doc.exists) throw new ActionError('الطلب غير موجود.');
    await ref.delete();
    await recordAudit(u, { action: 'delete', entityType: 'order', entityId: orderId, title: `طلب #${shortId(orderId)} (${doc.get('customerName') ?? ''})`, storeId: String(doc.get('storeId') ?? '') });
    return ok(undefined);
  });
}

export async function loadHistoryAction(opts: { before?: number; storeId?: string }) {
  return safe(async () => {
    const u = await requireStaff();
    return ok(await listOrderHistory(u, opts));
  });
}
