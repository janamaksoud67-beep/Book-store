'use client';
import { useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Settings2, Eye, EyeOff, CreditCard, Lock, Unlock, Package, ExternalLink, Store, MessageCircle } from 'lucide-react';
import { Img } from '@/shared/ui/Img';
import { Empty } from '@/shared/ui/Empty';
import { PageButtons, usePage } from '@/shared/ui/PageButtons';
import { useToast } from '@/shared/ui/Toast';
import { fmtDate } from '@/shared/lib/time';
import { usd } from '@/shared/lib/text';
import { notifySubscriptionPaidAction, renewStoreMonthAction, setStoreHiddenAction, setStoreOverrideAction } from '../../server/actions';
import { evaluateSubscription, subscriptionExpiryMs } from '../../domain/subscription';
import { storeStatus } from '../../domain/store-status';
import type { StoreRecord } from '../../domain/types';
import { StatusPill } from '../StatusPill';

export function StoresList({ stores, counts, isSuperAdmin }: { stores: StoreRecord[]; counts: Record<string, number>; isSuperAdmin: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) => start(async () => {
    const r = await fn();
    if (r.ok) { toast(msg); router.refresh(); } else toast(r.error ?? 'خطأ', 'error');
  });

  const pg = usePage(stores, 12);
  if (!stores.length) return <Empty icon={<Store aria-hidden />} title="لا توجد متاجر بعد" />;
  return (
    <>
    <div className="stores-grid">
      {pg.items.map(s => {
        const pub = { ...s, subExpiryMs: subscriptionExpiryMs(s) };
        const st = storeStatus(pub);
        const sub = evaluateSubscription(pub);
        return (
          <article key={s.id} className="store-card" style={{ opacity: s.active ? 1 : 0.65 }}>
            <div className="store-cover" style={{ aspectRatio: '16/7' }}>
              {s.image ? <Img src={s.image} alt={s.name} sizes="400px" /> : <div className="fallback">{s.name}</div>}
              <StatusPill kind={st.kind} lang="ar" />
            </div>
            <div className="store-card-body" style={{ gap: 10 }}>
              <div className="row"><h2 style={{ flex: 1 }}>{s.name}</h2>{s.hidden && <span className="pill pill--warn"><EyeOff aria-hidden /> مخفي</span>}{!s.active && <span className="pill pill--muted">متوقف</span>}</div>
              <div className="store-meta">
                <span><Package aria-hidden /> {counts[s.id] ?? 0} منتج</span>
                {sub.enabled && <span className={sub.blocked ? 'error-text' : ''}><CreditCard aria-hidden /> {usd(s.subFee)} · حتى {sub.expMs ? fmtDate(sub.expMs) : 'غير محدد'}</span>}
                {s.ownerEmail && <span dir="ltr">{s.ownerEmail}</span>}
              </div>
              {!isSuperAdmin && sub.blocked && (
                <div className="o-note" style={{ color: 'var(--bad)', background: 'var(--bad-bg)' }}>
                  المتجر مغلق بانتظار دفع الاشتراك ({usd(s.subFee)}) عبر Wish Money.
                  <button type="button" className="btn btn--wa btn--sm" style={{ marginTop: 8 }} onClick={() => start(async () => { const r = await notifySubscriptionPaidAction(s.id); if (r.ok) window.open(r.data, '_blank', 'noopener'); else toast(r.error, 'error'); })}>
                    <MessageCircle aria-hidden /> حوّلت المبلغ — أبلغ الإدارة
                  </button>
                </div>
              )}
              <div className="row" style={{ gap: 6 }}>
                <Link className="btn btn--sm" href={`/admin/stores/${s.id}`}><Settings2 aria-hidden /> إعدادات</Link>
                <Link className="btn btn--ghost btn--sm" href={`/admin/products?store=${s.id}`}><Package aria-hidden /> المنتجات</Link>
                <button type="button" className="btn btn--ghost btn--sm" disabled={pending} onClick={() => run(() => setStoreHiddenAction(s.id, !s.hidden), s.hidden ? 'تم إظهار المتجر' : 'تم إخفاء المتجر')}>{s.hidden ? <><Eye aria-hidden /> إظهار</> : <><EyeOff aria-hidden /> إخفاء</>}</button>
                <Link className="btn btn--ghost btn--sm" href={`/stores/${s.id}`} target="_blank" aria-label="عرض المتجر"><ExternalLink aria-hidden /></Link>
                {isSuperAdmin && <>
                  <button type="button" className="btn btn--soft btn--sm" disabled={pending} onClick={() => confirm(`تجديد اشتراك «${s.name}» لشهر؟`) && run(() => renewStoreMonthAction(s.id), 'تم تجديد الاشتراك لشهر')}><CreditCard aria-hidden /> تجديد شهر</button>
                  <button type="button" className="btn btn--ghost btn--sm" disabled={pending} onClick={() => run(() => setStoreOverrideAction(s.id, s.adminOverride === 'force_closed' ? 'auto' : 'force_closed'), 'تم التحديث')}>
                    {s.adminOverride === 'force_closed' ? <><Unlock aria-hidden /> إلغاء الإغلاق</> : <><Lock aria-hidden /> إغلاق قسري</>}
                  </button>
                </>}
              </div>
            </div>
          </article>
        );
      })}
    </div>
    <PageButtons page={pg.page} pages={pg.pages} onPage={n => { pg.setPage(n); scrollTo({ top: 0, behavior: 'smooth' }); }} label="صفحات المتاجر" />
    </>
  );
}
