import { beirutDayKey } from '@/shared/lib/time';
import { STATUS, type Order, type OrderStatus } from './types';

export type StatusTone = 'new' | 'prep' | 'ready' | 'road' | 'done' | 'cancel';
export const toneOf = (s: OrderStatus): StatusTone =>
  s === STATUS.prep ? 'prep' : s === STATUS.ready ? 'ready' : s === STATUS.road ? 'road' : s === STATUS.done ? 'done' : s === STATUS.cancel ? 'cancel' : 'new';

/** Customer-facing label keys (see i18n dict). */
export const customerLabelKey = (s: OrderStatus) =>
  ({ new: 'stNew', prep: 'stPrep', ready: 'stReady', road: 'stRoad', done: 'stDone', cancel: 'stCancel' } as const)[toneOf(s)];

/** Staff stage labels (admin is Arabic-only). */
export const STAGE_LABEL: Record<StatusTone, string> = {
  new: 'جديدة', prep: 'قيد التجهيز', ready: 'جاهزة', road: 'في الطريق', done: 'وصلت', cancel: 'ملغاة',
};

/** Allowed transitions per staff kind. Admin/owner: anything forward + cancel. */
export function allowedNext(kind: 'admin' | 'owner' | 'picker' | 'driver', from: OrderStatus): OrderStatus[] {
  if (kind === 'picker') return from === STATUS.new || from === STATUS.prep ? [STATUS.ready] : [];
  if (kind === 'driver') return from === STATUS.ready ? [STATUS.road, STATUS.done] : from === STATUS.road ? [STATUS.done] : [];
  const fwd: Partial<Record<OrderStatus, OrderStatus[]>> = {
    [STATUS.new]: [STATUS.prep, STATUS.done, STATUS.cancel],
    [STATUS.prep]: [STATUS.ready, STATUS.done, STATUS.cancel],
    [STATUS.ready]: [STATUS.road, STATUS.done, STATUS.cancel],
    [STATUS.road]: [STATUS.done, STATUS.cancel],
    [STATUS.done]: [STATUS.cancel],
  };
  return fwd[from] ?? [];
}

/** Completed orders stay on the board for the day they were delivered; cancelled go straight to history. */
export function isHistory(o: Pick<Order, 'status' | 'deliveredAtMs' | 'statusAtMs' | 'createdAtMs'>, now = Date.now()) {
  if (o.status === STATUS.cancel) return true;
  if (o.status === STATUS.done) return beirutDayKey(o.deliveredAtMs || o.statusAtMs || o.createdAtMs) !== beirutDayKey(now);
  return false;
}

export function dashboardStats(orders: Order[], now = Date.now()) {
  const today = beirutDayKey(now);
  const todays = orders.filter(o => beirutDayKey(o.createdAtMs) === today && o.status !== STATUS.cancel);
  const delivered = orders.filter(o => o.status === STATUS.done && beirutDayKey(o.deliveredAtMs || o.statusAtMs || o.createdAtMs) === today);
  let items = 0, sales = 0, mins = 0, timed = 0;
  todays.forEach(o => { sales += o.total || 0; o.items.forEach(it => (items += it.qty || 1)); });
  delivered.forEach(o => {
    const e = o.deliveredAtMs || o.statusAtMs || 0;
    if (o.createdAtMs && e >= o.createdAtMs) { mins += Math.round((e - o.createdAtMs) / 60000); timed++; }
  });
  return { todayCount: todays.length, deliveredCount: delivered.length, items, sales, avgMins: timed ? Math.round(mins / timed) : 0 };
}
