import { addMonthsClamped, parseDateInput } from '@/shared/lib/time';
import { SITE } from '@/shared/config/site';
import type { AdminOverride, StoreRecord } from './types';

export function subscriptionExpiryMs(st: Pick<StoreRecord, 'subDueDateMs' | 'subDueDate' | 'subPaidDateMs' | 'subPaidDate'>) {
  if (st.subDueDateMs) return Number(st.subDueDateMs);
  const due = parseDateInput(st.subDueDate);
  if (due) return due.getTime();
  const paid = st.subPaidDateMs ? Number(st.subPaidDateMs) : parseDateInput(st.subPaidDate)?.getTime() || 0;
  return paid ? addMonthsClamped(new Date(paid), 1).getTime() : 0;
}

export interface SubscriptionState { enabled: boolean; blocked: boolean; expMs: number; override: AdminOverride }

export function evaluateSubscription(st: { subEnabled: boolean; subExpiryMs: number; adminOverride: AdminOverride }, now = Date.now()): SubscriptionState {
  const override = st.adminOverride || 'auto';
  if (override === 'force_open') return { enabled: st.subEnabled, blocked: false, expMs: st.subExpiryMs, override };
  if (override === 'force_closed') return { enabled: st.subEnabled, blocked: true, expMs: st.subExpiryMs, override };
  if (!st.subEnabled) return { enabled: false, blocked: false, expMs: st.subExpiryMs, override };
  return { enabled: true, blocked: !(st.subExpiryMs > now), expMs: st.subExpiryMs, override };
}

export const subFeeOf = (st: { subFee?: number }) => Number(st.subFee ?? SITE.defaultSubFee) || SITE.defaultSubFee;
