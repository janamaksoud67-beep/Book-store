'use client';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Phone, MapPin, MessageCircle, ShoppingBasket, DollarSign, Timer, Inbox, Trash2, Smartphone } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';
import { PinDialog } from '@/shared/ui/PinDialog';
import { useToast } from '@/shared/ui/Toast';
import { usd, shortId, waNumber } from '@/shared/lib/text';
import { fmtDateTime } from '@/shared/lib/time';
import type { StaffKind } from '@/modules/identity';
import { deleteOrderAction, updateOrderStatusAction } from '../../server/actions';
import { allowedNext, dashboardStats, isHistory, STAGE_LABEL, toneOf, type StatusTone } from '../../domain/status';
import { STATUS, type Order, type OrderStatus } from '../../domain/types';
import { useLiveOrders } from './useLiveOrders';

const ACTION_LABEL: Record<OrderStatus, string> = {
  [STATUS.new]: 'جديد', [STATUS.prep]: 'بدء التجهيز', [STATUS.ready]: 'تم التجهيز', [STATUS.road]: 'خرج للتوصيل', [STATUS.done]: 'تم التوصيل', [STATUS.cancel]: 'إلغاء',
};
const TABS_BY_KIND: Record<StaffKind, StatusTone[]> = {
  admin: ['new', 'prep', 'ready', 'road', 'done'], owner: ['new', 'prep', 'ready', 'road', 'done'], picker: ['new', 'prep'], driver: ['ready', 'road'],
};

export function OrdersBoard({ initial, kind, roleByStore, storeNames, scope }: {
  initial: Order[]; kind: StaffKind; roleByStore: Record<string, StaffKind>; storeNames: Record<string, string>; scope: { all: boolean; storeIds: string[] };
}) {
  const toast = useToast();
  const router = useRouter();
  const { orders, live } = useLiveOrders(initial, scope, () => toast('🔔 وصل طلب جديد'));
  const tabs = TABS_BY_KIND[kind];
  const [tab, setTab] = useState<StatusTone>(tabs[0]);
  const [store, setStore] = useState<string>('all');
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [del, setDel] = useState<{ id: string; error?: string } | null>(null);

  // Without realtime (rules not deployed / offline), refresh server data periodically.
  useEffect(() => {
    if (live) return;
    const iv = setInterval(() => { if (!document.hidden) router.refresh(); }, 20000);
    return () => clearInterval(iv);
  }, [live, router]);

  const visible = useMemo(() => orders.filter(o => !isHistory(o) && (store === 'all' || o.storeId === store)), [orders, store]);
  const counts = useMemo(() => Object.fromEntries(tabs.map(tn => [tn, visible.filter(o => toneOf(o.status) === tn).length])), [visible, tabs]);
  const list = visible.filter(o => toneOf(o.status) === tab);
  const stats = useMemo(() => dashboardStats(orders.filter(o => store === 'all' || o.storeId === store)), [orders, store]);
  const showKpis = kind === 'admin' || kind === 'owner';
  const stores = Object.entries(storeNames);

  const move = (o: Order, next: OrderStatus) => {
    setBusyId(o.id);
    start(async () => {
      const r = await updateOrderStatusAction(o.id, next);
      setBusyId(null);
      if (r.ok) { toast(`طلب #${shortId(o.id)} → ${next}`); if (!live) router.refresh(); } else toast(r.error, 'error');
    });
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      {showKpis && (
        <div className="kpis">
          <Kpi icon={<Inbox />} label="طلبات اليوم" value={String(stats.todayCount)} sub={`وصلت اليوم: ${stats.deliveredCount}`} />
          <Kpi icon={<ShoppingBasket />} label="قطع مباعة" value={String(stats.items)} sub="ضمن طلبات اليوم" />
          <Kpi icon={<DollarSign />} label="مبيعات اليوم" value={usd(stats.sales)} sub="مجموع الطلبات" />
          <Kpi icon={<Timer />} label="متوسط التوصيل" value={`${stats.avgMins} د`} sub="من الطلب حتى الوصول" />
        </div>
      )}

      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="stage-tabs" role="group" aria-label="مراحل الطلب">
          {tabs.map(tn => (
            <button key={tn} type="button" className={`stage-tab ${tn === 'new' && counts.new ? 'has-new' : ''}`} aria-pressed={tab === tn} onClick={() => setTab(tn)}>
              {STAGE_LABEL[tn]} <span className="c num">{counts[tn]}</span>
            </button>
          ))}
        </div>
        <span className={`live-dot ${live ? '' : 'off'}`}>{live ? 'مباشر' : 'تحديث كل 20 ثانية'}</span>
      </div>

      {stores.length > 1 && (
        <div className="chips">
          <button type="button" className="chip" aria-pressed={store === 'all'} onClick={() => setStore('all')}>كل المتاجر</button>
          {stores.map(([id, name]) => <button key={id} type="button" className="chip" aria-pressed={store === id} onClick={() => setStore(id)}>{name}</button>)}
        </div>
      )}

      {list.length ? (
        <div className="orders-grid">
          {list.map(o => {
            const role = kind === 'admin' ? 'admin' : roleByStore[o.storeId] ?? kind;
            const nexts = allowedNext(role, o.status);
            return (
              <article key={o.id} className="order-card" data-tone={toneOf(o.status)}>
                <div className="o-head">
                  <span className="o-id num">#{shortId(o.id)}</span>
                  <span className="pill pill--muted">{o.storeName}</span>
                  <span className={`pill ${o.source === 'whatsapp' ? 'pill--ok' : 'pill--info'}`}>{o.source === 'whatsapp' ? <><MessageCircle aria-hidden /> واتساب</> : <><Smartphone aria-hidden /> التطبيق</>}</span>
                  <span className="o-time">{fmtDateTime(o.createdAtMs)}</span>
                </div>
                <div className="o-cust">
                  <strong>{o.customerName}</strong>
                  <a href={`tel:${o.customerPhone}`} dir="ltr"><Phone aria-hidden />{o.customerPhone}</a>
                  <a href={`https://wa.me/${waNumber(o.customerPhone)}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden />واتساب</a>
                </div>
                {(o.customerArea || o.mapsUrl) && (
                  <div className="o-cust"><span><MapPin aria-hidden />{o.customerArea || '—'}</span>{o.mapsUrl && <a href={o.mapsUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>فتح الخريطة</a>}</div>
                )}
                <ul className="o-items">
                  {o.items.map((it, i) => <li key={i}><span>{it.title} × {it.qty}</span><span className="num">{it.price == null ? 'عند التأكيد' : usd(it.price * it.qty)}</span></li>)}
                </ul>
                {o.note && <div className="o-note">ملاحظة: {o.note}</div>}
                <div className="o-total"><span>الإجمالي {o.deliveryFee ? <span className="hint">(توصيل {usd(o.deliveryFee)})</span> : null}</span><span className="num">{usd(o.total)}{o.pendingCount ? ` +${o.pendingCount}` : ''}</span></div>
                {(nexts.length > 0 || kind === 'admin') && (
                  <div className="o-actions">
                    {nexts.filter(n => n !== STATUS.cancel).map(n => (
                      <button key={n} type="button" className={`btn btn--sm ${n === STATUS.done ? 'btn--wa' : ''}`} disabled={pending && busyId === o.id} onClick={() => move(o, n)}>{ACTION_LABEL[n]}</button>
                    ))}
                    {nexts.includes(STATUS.cancel) && <button type="button" className="btn btn--sm btn--danger-ghost" disabled={pending && busyId === o.id} onClick={() => confirm('إلغاء هذا الطلب؟') && move(o, STATUS.cancel)}>إلغاء</button>}
                    {kind === 'admin' && <button type="button" className="btn btn--sm btn--danger-ghost" aria-label="حذف الطلب" onClick={() => setDel({ id: o.id })}><Trash2 aria-hidden /></button>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <Empty icon={<Inbox aria-hidden />} title="لا توجد طلبات في هذه المرحلة" />
      )}

      <PinDialog
        open={!!del} title="حذف الطلب نهائياً" description={del ? `سيتم حذف الطلب #${shortId(del.id)} نهائياً.` : ''} error={del?.error} busy={pending}
        onCancel={() => setDel(null)}
        onConfirm={pin => del && start(async () => {
          const r = await deleteOrderAction(del.id, pin);
          if (r.ok) { setDel(null); toast('تم حذف الطلب'); if (!live) router.refresh(); } else setDel({ ...del, error: r.error });
        })}
      />
    </div>
  );
}

function Kpi({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="kpi">
      <div className="k-head"><span>{label}</span><span className="k-ic" aria-hidden>{icon}</span></div>
      <div className="k-val num">{value}</div>
      <div className="k-sub">{sub}</div>
    </div>
  );
}
