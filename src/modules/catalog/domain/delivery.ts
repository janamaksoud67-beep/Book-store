import { norm } from '@/shared/lib/text';
import type { DeliveryZone } from './types';

/** Fee for the first zone whose name matches the typed area; otherwise the store default. */
export function deliveryFeeFor(st: { deliveryZones: DeliveryZone[]; defaultDeliveryFee: number }, area: string) {
  const q = norm(area);
  if (q) {
    for (const z of st.deliveryZones || []) {
      const za = norm(z.area);
      if (za && (q.includes(za) || za.includes(q))) return Number(z.fee) || 0;
    }
  }
  return Number(st.defaultDeliveryFee) || 0;
}

export const minDeliveryFee = (st: { deliveryZones: DeliveryZone[]; defaultDeliveryFee: number }) => {
  const fees = [...(st.deliveryZones || []).map(z => Number(z.fee) || 0), Number(st.defaultDeliveryFee) || 0].filter(f => f > 0);
  return fees.length ? Math.min(...fees) : 0;
};

export const DEFAULT_TRIPOLI_ZONES: DeliveryZone[] = [
  { area: 'القبة', fee: 2 }, { area: 'التبانة', fee: 2 }, { area: 'أبو سمراء', fee: 2 }, { area: 'الزاهرية', fee: 2 },
  { area: 'الميناء', fee: 2.5 }, { area: 'البحصاص', fee: 2.5 }, { area: 'ضهر العين', fee: 3 }, { area: 'الضم والفرز', fee: 2 },
];
