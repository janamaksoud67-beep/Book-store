'use client';
import { useState, useTransition } from 'react';
import { History } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';
import { useToast } from '@/shared/ui/Toast';
import { usd, shortId } from '@/shared/lib/text';
import { fmtDateTime } from '@/shared/lib/time';
import { loadHistoryAction } from '../../server/actions';
import { STAGE_LABEL, toneOf } from '../../domain/status';
import type { Order } from '../../domain/types';

const PILL = { new: 'pill--bad', prep: 'pill--warn', ready: 'pill--info', road: 'pill--primary', done: 'pill--ok', cancel: 'pill--muted' } as const;

export function OrderHistory({ initial, next: initialNext, storeNames }: { initial: Order[]; next: number | null; storeNames: Record<string, string> }) {
  const toast = useToast();
  const [orders, setOrders] = useState(initial);
  const [next, setNext] = useState(initialNext);
  const [store, setStore] = useState('');
  const [pending, start] = useTransition();
  const load = (reset: boolean, storeId = store) => start(async () => {
    const r = await loadHistoryAction({ before: reset ? undefined : next ?? undefined, storeId: storeId || undefined });
    if (!r.ok) return toast(r.error, 'error');
    setOrders(o => (reset ? r.data.orders : [...o, ...r.data.orders]));
    setNext(r.data.next);
  });
  const stores = Object.entries(storeNames);
  return (
    <div className="stack">
      {stores.length > 1 && (
        <div className="chips">
          <button type="button" className="chip" aria-pressed={!store} onClick={() => { setStore(''); load(true, ''); }}>كل المتاجر</button>
          {stores.map(([id, n]) => <button key={id} type="button" className="chip" aria-pressed={store === id} onClick={() => { setStore(id); load(true, id); }}>{n}</button>)}
        </div>
      )}
      {orders.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>الطلب</th><th>الزبون</th><th>المتجر</th><th>الحالة</th><th>الإجمالي</th><th>التاريخ</th></tr></thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td data-cell="thumb"><strong className="num">#{shortId(o.id)}</strong></td>
                  <td data-cell="main">{o.customerName} <span className="hint num" dir="ltr">{o.customerPhone}</span></td>
                  <td data-cell="extra">{o.storeName}</td>
                  <td data-cell="toggle"><span className={`pill ${PILL[toneOf(o.status)]}`}>{STAGE_LABEL[toneOf(o.status)]}</span></td>
                  <td data-cell="actions"><span className="num">{usd(o.total)}</span> · <span className="hint">{o.items.length} منتج</span></td>
                  <td data-cell="extra" className="hint">{fmtDateTime(o.createdAtMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty icon={<History aria-hidden />} title="لا توجد طلبات" />}
      {next && <button type="button" className="btn btn--ghost" style={{ justifySelf: 'center' }} disabled={pending} onClick={() => load(false)}>{pending ? 'جارٍ التحميل…' : 'تحميل المزيد'}</button>}
    </div>
  );
}
