'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { PackageOpen } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';
import { t, type Lang } from '@/shared/i18n/dict';
import { usd, shortId } from '@/shared/lib/text';
import { fmtDate } from '@/shared/lib/time';
import { mergeTracked, useMyOrders } from './my-orders-store';
import { ACTIVE_STATUSES, STATUS, type OrderStatus } from '../domain/types';
import { customerLabelKey, toneOf } from '../domain/status';

const STEPS: readonly OrderStatus[] = [STATUS.new, STATUS.prep, STATUS.ready, STATUS.road, STATUS.done];
const TONE_PILL = { new: 'pill--info', prep: 'pill--warn', ready: 'pill--info', road: 'pill--primary', done: 'pill--ok', cancel: 'pill--bad' } as const;

/** Polls the tracking endpoint while visible (cheap: one batched read of ≤30 docs). */
export function MyOrdersView({ lang }: { lang: Lang }) {
  const d = t(lang);
  const orders = useMyOrders().filter(o => !o.gone);
  const activeIds = orders.filter(o => ACTIVE_STATUSES.includes(o.status)).map(o => o.id).join(',');

  useEffect(() => {
    const ids = activeIds ? activeIds.split(',') : [];
    if (!ids.length) return;
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch('/api/orders/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) });
        if (res.ok && !stop) mergeTracked((await res.json()).orders, ids);
      } catch { /* offline: try again later */ }
    };
    tick();
    const iv = setInterval(tick, 20000);
    document.addEventListener('visibilitychange', tick);
    return () => { stop = true; clearInterval(iv); document.removeEventListener('visibilitychange', tick); };
  }, [activeIds]);

  if (!orders.length) {
    return <Empty icon={<PackageOpen aria-hidden />} title={d.noOrders}><p>{d.noOrdersSub}</p><Link className="btn" href="/">{d.browseStores}</Link></Empty>;
  }
  const active = orders.filter(o => ACTIVE_STATUSES.includes(o.status));
  const hist = orders.filter(o => !ACTIVE_STATUSES.includes(o.status));
  const block = (title: string, list: typeof orders) => list.length > 0 && (
    <section className="stack">
      <h2 className="section-title">{title}</h2>
      <div className="list-group">
        {list.map(o => {
          const step = STEPS.indexOf(o.status);
          return (
            <div className="order-row" key={o.id}>
              <div className="row"><strong className="num">#{shortId(o.id)}</strong><span>— {o.storeName}</span><span className="spacer" /><span className={`pill ${TONE_PILL[toneOf(o.status)]}`}>{d[customerLabelKey(o.status)]}</span></div>
              <div className="hint">{fmtDate(o.createdAtMs, lang)} • <span className="num">{usd(o.total)}</span></div>
              {o.items?.length > 0 && <div className="hint">{o.items.map(i => `${i.title} ×${i.qty}`).join('، ')}</div>}
              {step >= 0 && o.status !== STATUS.done && <div className="progress" aria-hidden>{STEPS.map((_, i) => <span key={i} className={i <= step ? 'on' : ''} />)}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
  return <div className="stack" style={{ gap: 24, marginTop: 12 }}>{block(d.activeOrders, active)}{block(d.history, hist)}</div>;
}
