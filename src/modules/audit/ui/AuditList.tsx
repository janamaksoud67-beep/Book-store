'use client';
import { useDeferredValue, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, ScrollText, Search } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';
import { PageButtons, usePage } from '@/shared/ui/PageButtons';
import { useToast } from '@/shared/ui/Toast';
import { fmtDateTime } from '@/shared/lib/time';
import { norm } from '@/shared/lib/text';
import { restoreFromAuditAction } from '@/modules/catalog/actions';
import { ACTION_LABEL, ENTITY_LABEL, type AuditAction, type AuditEntry } from '../types';

const TONE: Record<AuditAction, string> = { create: 'pill--ok', update: 'pill--info', delete: 'pill--bad', restore: 'pill--warn' };

export function AuditList({ entries, storeNames }: { entries: AuditEntry[]; storeNames: Record<string, string> }) {
  const toast = useToast();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [pending, start] = useTransition();
  const dq = useDeferredValue(q);
  const list = useMemo(() => {
    const n = norm(dq);
    return entries.filter(e => (action === 'all' || e.action === action) && (!n || norm(`${e.title} ${e.actor} ${storeNames[e.storeId] ?? ''}`).includes(n)));
  }, [entries, dq, action, storeNames]);
  const pg = usePage(list, 25, `${dq}|${action}`);

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="row" style={{ gap: 10 }}>
        <div className="search-box field" style={{ flex: '1 1 240px' }}><Search aria-hidden /><input type="search" placeholder="بحث بالعنوان أو المستخدم…" value={q} onChange={e => setQ(e.target.value)} aria-label="بحث" /></div>
        <div className="chips">
          {(['all', 'create', 'update', 'delete', 'restore'] as const).map(a => (
            <button key={a} type="button" className="chip" aria-pressed={action === a} onClick={() => setAction(a)}>{a === 'all' ? 'الكل' : ACTION_LABEL[a]}</button>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className="table-wrap">
          {pg.items.map(e => (
            <div key={e.id} className="audit-row">
              <span className={`pill ${TONE[e.action]}`}>{ACTION_LABEL[e.action]}</span>
              <div style={{ minWidth: 0 }}>
                <strong>{ENTITY_LABEL[e.entityType]}: {e.title}</strong>
                <div className="hint">{e.actor}{e.storeId && storeNames[e.storeId] ? ` · ${storeNames[e.storeId]}` : ''} · {fmtDateTime(e.ts)}</div>
              </div>
              {e.action === 'delete' && e.hasSnapshot && (e.entityType === 'item' || e.entityType === 'store' || e.entityType === 'global') ? (
                <button type="button" className="btn btn--soft btn--sm" disabled={pending} onClick={() => confirm(`استعادة «${e.title}»؟`) && start(async () => {
                  const r = await restoreFromAuditAction(e.id);
                  if (r.ok) { toast('تمت الاستعادة'); router.refresh(); } else toast(r.error, 'error');
                })}><RotateCcw aria-hidden /> استعادة</button>
              ) : <span />}
            </div>
          ))}
        </div>
      ) : <Empty icon={<ScrollText aria-hidden />} title="لا توجد سجلات" />}
      <PageButtons page={pg.page} pages={pg.pages} onPage={n => { pg.setPage(n); scrollTo({ top: 0, behavior: 'smooth' }); }} label="صفحات السجل" />
    </div>
  );
}
