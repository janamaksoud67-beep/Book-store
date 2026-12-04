'use client';
import { useOptimistic, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, MailOpen, MessageCircle, Phone, Trash2 } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';
import { PageButtons, usePage } from '@/shared/ui/PageButtons';
import { useToast } from '@/shared/ui/Toast';
import { fmtDateTime } from '@/shared/lib/time';
import { waNumber } from '@/shared/lib/text';
import { deleteMessageAction, setMessageReadAction } from '../server/actions';
import type { InboxMessage } from '../types';

export function MessagesList({ messages }: { messages: InboxMessage[] }) {
  const toast = useToast();
  const router = useRouter();
  const [, start] = useTransition();
  const [list, apply] = useOptimistic(messages, (cur, a: { id: string; read?: boolean; gone?: boolean }) =>
    a.gone ? cur.filter(m => m.id !== a.id) : cur.map(m => (m.id === a.id ? { ...m, read: a.read ?? m.read } : m)));

  const pg = usePage(list, 20);
  if (!list.length) return <Empty icon={<Mail aria-hidden />} title="لا توجد رسائل" />;
  return (
    <>
    <div className="orders-grid">
      {pg.items.map(m => (
        <article key={m.id} className="order-card" data-tone={m.read ? 'done' : 'new'}>
          <div className="o-head">
            <strong style={{ flex: 1 }}>{m.name || 'بدون اسم'}</strong>
            {!m.read && <span className="pill pill--bad">جديدة</span>}
            <span className="o-time">{fmtDateTime(m.createdAtMs)}</span>
          </div>
          <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{m.message}</p>
          {m.phone && (
            <div className="o-cust">
              <a href={`tel:${m.phone}`} dir="ltr"><Phone aria-hidden />{m.phone}</a>
              <a href={`https://wa.me/${waNumber(m.phone)}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden />واتساب</a>
            </div>
          )}
          <div className="o-actions">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => start(async () => {
              apply({ id: m.id, read: !m.read });
              const r = await setMessageReadAction(m.id, !m.read);
              if (!r.ok) toast(r.error, 'error'); router.refresh();
            })}>{m.read ? <><Mail aria-hidden /> غير مقروءة</> : <><MailOpen aria-hidden /> تمت القراءة</>}</button>
            <button type="button" className="btn btn--danger-ghost btn--sm" aria-label="حذف الرسالة" onClick={() => confirm('حذف هذه الرسالة؟') && start(async () => {
              apply({ id: m.id, gone: true });
              const r = await deleteMessageAction(m.id);
              if (r.ok) toast('تم الحذف'); else toast(r.error, 'error');
              router.refresh();
            })}><Trash2 aria-hidden /></button>
          </div>
        </article>
      ))}
    </div>
    <PageButtons page={pg.page} pages={pg.pages} onPage={n => { pg.setPage(n); scrollTo({ top: 0, behavior: 'smooth' }); }} label="صفحات الرسائل" />
    </>
  );
}
