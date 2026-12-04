import { beirutMinutesNow } from '@/shared/lib/time';
import { evaluateSubscription } from './subscription';
import type { PublicStore } from './types';

export type StatusKind = 'open' | 'soon' | 'closed' | 'unpaid';
export interface StoreStatus { kind: StatusKind; canOrder: boolean; open: string; close: string; inHoursMode: boolean }

const parseMinutes = (hhmm: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  return h > 23 || mi > 59 ? null : h * 60 + mi;
};

export function isWithinHours(open: string, close: string, nowMin = beirutMinutesNow()) {
  const o = parseMinutes(open), c = parseMinutes(close);
  if (o == null || c == null || o === c) return true;
  return o < c ? nowMin >= o && nowMin < c : nowMin >= o || nowMin < c;
}

/** Single source of truth for "can this store take orders right now" — used by UI and by placeOrder. */
export function storeStatus(st: Pick<PublicStore, 'statusMode' | 'openTime' | 'closeTime' | 'subEnabled' | 'subExpiryMs' | 'adminOverride'>, now = new Date()): StoreStatus {
  const open = (st.openTime || '').trim(), close = (st.closeTime || '').trim();
  const base = { open, close, inHoursMode: st.statusMode === 'hours' };
  if (evaluateSubscription(st, now.getTime()).blocked) return { ...base, kind: 'unpaid', canOrder: false };
  switch (st.statusMode) {
    case 'soon': return { ...base, kind: 'soon', canOrder: false };
    case 'closed': return { ...base, kind: 'closed', canOrder: false };
    case 'hours': {
      const ok = isWithinHours(open, close, beirutMinutesNow(now));
      return { ...base, kind: ok ? 'open' : 'closed', canOrder: ok };
    }
    default: return { ...base, kind: 'open', canOrder: true };
  }
}
