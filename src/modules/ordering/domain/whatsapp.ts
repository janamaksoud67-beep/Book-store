import type { Dict } from '@/shared/i18n/dict';
import { mapsUrl, usd } from '@/shared/lib/text';
import type { OrderItem } from './types';

export function orderWhatsappText(d: Dict, o: {
  storeName: string; shortId: string; items: OrderItem[]; subtotal: number; deliveryFee: number; total: number; pendingCount: number;
  name: string; phone: string; area: string; note: string; location?: { lat: number; lng: number } | null;
}) {
  const lines = o.items.map(it => `• ${it.title} × ${it.qty}${it.price != null ? ` — ${usd(it.price * it.qty)}` : ''}`);
  return [
    `*${d.wOrder} — ${o.storeName}*`, `${d.wNo}: #${o.shortId}`, '', ...lines, '',
    `${d.wSub}: ${usd(o.subtotal)}`, `${d.wDeliv}: ${usd(o.deliveryFee)}`,
    `${d.wTotal}: ${usd(o.total)}${o.pendingCount ? ` (+ ${o.pendingCount} ${d.wPend})` : ''}`, '',
    `${d.wCust}: ${o.name}`, `${d.wPhone}: ${o.phone}`, `${d.wAddr}: ${o.area || '-'}`,
    ...(o.location ? [`${d.wMap}: ${mapsUrl(o.location)}`] : []),
    ...(o.note ? [`${d.wNote}: ${o.note}`] : []),
  ].join('\n');
}
