import { ALL_STATUSES, STATUS, type Order, type OrderStatus } from './types';

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const str = (v: unknown) => (v == null ? '' : String(v));
type Ts = { toMillis?: () => number } | undefined;

/** Normalises a raw order document (admin SDK or web SDK) into an Order. */
export function parseOrder(id: string, d: Record<string, unknown>): Order {
  const status = (ALL_STATUSES.includes(d.status as OrderStatus) ? d.status : STATUS.new) as OrderStatus;
  const created = num(d.createdAtMs) || ((d.createdAt as Ts)?.toMillis?.() ?? 0);
  const loc = d.location as { lat?: unknown; lng?: unknown } | undefined;
  return {
    id, storeId: str(d.storeId), storeName: str(d.storeName), source: d.source === 'whatsapp' ? 'whatsapp' : 'app',
    customerName: str(d.customerName), customerPhone: str(d.customerPhone), customerArea: str(d.customerArea), note: str(d.note),
    location: loc && Number.isFinite(Number(loc.lat)) ? { lat: Number(loc.lat), lng: Number(loc.lng) } : null,
    mapsUrl: str(d.mapsUrl).startsWith('https://www.google.com/maps') ? str(d.mapsUrl) : '',
    items: Array.isArray(d.items)
      ? (d.items as Record<string, unknown>[]).map(it => ({ itemId: str(it.itemId), title: str(it.title), category: str(it.category), qty: num(it.qty) || 1, price: it.price == null ? null : num(it.price) }))
      : [],
    subtotal: num(d.subtotal), deliveryFee: num(d.deliveryFee), total: num(d.total), pendingCount: num(d.pendingCount),
    status, createdAtMs: created, statusAtMs: num(d.statusAtMs) || undefined, deliveredAtMs: num(d.deliveredAtMs) || undefined,
  };
}
