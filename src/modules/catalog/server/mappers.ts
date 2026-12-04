import 'server-only';
import type { DocumentSnapshot, Timestamp } from 'firebase-admin/firestore';
import { publicImageSrc } from '@/shared/lib/image-url';
import { SITE } from '@/shared/config/site';
import { subscriptionExpiryMs } from '../domain/subscription';
import type { GlobalItem, ProductRecord, PublicProduct, PublicStore, StoreRecord, ViewSize } from '../domain/types';

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const tsMs = (v: unknown) => (v && typeof (v as Timestamp).toMillis === 'function' ? (v as Timestamp).toMillis() : 0);
const VIEWS: ViewSize[] = ['large', 'medium', 'small', 'list'];

export function toStore(doc: DocumentSnapshot): StoreRecord {
  const d = doc.data() ?? {};
  return {
    id: doc.id,
    name: str(d.name), type: str(d.type), meta: str(d.meta), description: str(d.description), image: str(d.image),
    active: d.active !== false, hidden: !!d.hidden,
    statusMode: ['open', 'soon', 'closed', 'hours'].includes(d.statusMode) ? d.statusMode : 'open',
    openTime: str(d.openTime), closeTime: str(d.closeTime),
    adminOverride: ['auto', 'force_open', 'force_closed'].includes(d.adminOverride) ? d.adminOverride : 'auto',
    subEnabled: !!d.subEnabled, subFee: num(d.subFee, SITE.defaultSubFee),
    subPaidDate: str(d.subPaidDate), subPaidDateMs: num(d.subPaidDateMs), subDueDate: str(d.subDueDate), subDueDateMs: num(d.subDueDateMs),
    deliveryZones: Array.isArray(d.deliveryZones) ? d.deliveryZones.map((z: { area?: unknown; fee?: unknown }) => ({ area: str(z?.area), fee: num(z?.fee) })).filter((z: { area: string }) => z.area) : [],
    defaultDeliveryFee: num(d.defaultDeliveryFee),
    ownerEmail: str(d.ownerEmail).toLowerCase(), pickerEmail: str(d.pickerEmail).toLowerCase(), driverEmail: str(d.driverEmail).toLowerCase(),
    theme: d.theme === 'dark' ? 'dark' : 'light', lang: d.lang === 'en' ? 'en' : 'ar',
    viewSize: VIEWS.includes(d.viewSize) ? d.viewSize : 'large',
    whatsapp: str(d.whatsapp), order: num(d.order), updatedAtMs: tsMs(d.updatedAt),
  };
}

export function toPublicStore(s: StoreRecord): PublicStore {
  return {
    id: s.id, name: s.name, type: s.type, meta: s.meta, description: s.description,
    image: s.image ? publicImageSrc('s', s.id, 0, s.image, s.updatedAtMs) : '',
    statusMode: s.statusMode, openTime: s.openTime, closeTime: s.closeTime, adminOverride: s.adminOverride,
    subEnabled: s.subEnabled, subExpiryMs: subscriptionExpiryMs(s),
    deliveryZones: s.deliveryZones, defaultDeliveryFee: s.defaultDeliveryFee,
    theme: s.theme, lang: s.lang, viewSize: s.viewSize, whatsapp: s.whatsapp,
  };
}

export function toProduct(doc: DocumentSnapshot): ProductRecord {
  const d = doc.data() ?? {};
  const price = d.price == null || d.price === '' ? null : num(d.price, NaN);
  return {
    id: doc.id, storeId: str(d.storeId), barcode: str(d.barcode),
    category: str(d.category).trim() || 'عام', title: str(d.title), author: str(d.author), description: str(d.description),
    price: price == null || Number.isNaN(price) ? null : price, oldPrice: num(d.oldPrice),
    available: d.available !== false, isNew: !!d.isNew,
    images: Array.isArray(d.images) ? d.images.map(str).filter(Boolean) : [],
    order: num(d.order), updatedAtMs: tsMs(d.updatedAt),
  };
}

export function toPublicProduct(p: ProductRecord): PublicProduct {
  return {
    id: p.id, storeId: p.storeId, category: p.category, title: p.title, author: p.author, description: p.description,
    price: p.price, oldPrice: p.oldPrice, available: p.available, isNew: p.isNew,
    images: p.images.map((src, i) => publicImageSrc('p', p.id, i, src, p.updatedAtMs)).filter(Boolean),
  };
}

/** Admin listing still must not ship base64 blobs to the browser. */
export const toAdminProduct = (p: ProductRecord): ProductRecord => ({
  ...p, images: p.images.map((src, i) => publicImageSrc('p', p.id, i, src, p.updatedAtMs)).filter(Boolean),
});
export const toAdminStore = (s: StoreRecord): StoreRecord => ({ ...s, image: s.image ? publicImageSrc('s', s.id, 0, s.image, s.updatedAtMs) : '' });

export function toGlobal(doc: DocumentSnapshot, forClient = true): GlobalItem {
  const d = doc.data() ?? {};
  const updatedAtMs = num(d.updatedAtMs);
  const image = str(d.image);
  return {
    id: doc.id, code: str(d.code), category: str(d.category) || 'عام', title: str(d.title), author: str(d.author),
    description: str(d.description), price: d.price == null || d.price === '' ? null : num(d.price),
    image: forClient && image ? publicImageSrc('g', doc.id, 0, image, updatedAtMs) : image, updatedAtMs,
  };
}

export const byOrderDesc = <T extends { order: number }>(a: T, b: T) => (b.order || 0) - (a.order || 0);
