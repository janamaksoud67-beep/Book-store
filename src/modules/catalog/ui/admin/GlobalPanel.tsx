'use client';
import { useDeferredValue, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Pencil, Trash2, Save, Globe, X } from 'lucide-react';
import { Img } from '@/shared/ui/Img';
import { Empty } from '@/shared/ui/Empty';
import { PageButtons, usePage } from '@/shared/ui/PageButtons';
import { useToast } from '@/shared/ui/Toast';
import { norm, usd } from '@/shared/lib/text';
import { deleteGlobalItemAction, saveGlobalItemAction } from '../../server/actions';
import type { GlobalItem } from '../../domain/types';
import { BarcodeScanner } from './BarcodeScanner';
import { ImageUploader } from './ImageUploader';

const EMPTY = { id: undefined as string | undefined, code: '', category: '', title: '', author: '', description: '', price: '', image: '' };

export function GlobalPanel({ items }: { items: GlobalItem[] }) {
  const toast = useToast();
  const router = useRouter();
  const [f, setF] = useState(EMPTY);
  const [q, setQ] = useState('');
  const [pending, start] = useTransition();
  const dq = useDeferredValue(q);
  const list = useMemo(() => { const n = norm(dq); return items.filter(g => !n || norm(`${g.code} ${g.title} ${g.category} ${g.author}`).includes(n)); }, [items, dq]);
  const edit = (g: GlobalItem) => { setF({ id: g.id, code: g.code, category: g.category, title: g.title, author: g.author, description: g.description, price: g.price == null ? '' : String(g.price), image: g.image }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onCode = (code: string) => { const ex = items.find(g => norm(g.code) === norm(code)); if (ex) { edit(ex); toast(`تعديل «${ex.title}»`); } else setF(x => ({ ...x, code })); };

  const pg = usePage(list, 30, dq);
  return (
    <div className="form-layout">
      <form className="form-section" onSubmit={e => { e.preventDefault(); start(async () => {
        const r = await saveGlobalItemAction({ ...f, price: f.price === '' ? null : Number(f.price) });
        if (!r.ok) return toast(r.error, 'error');
        toast(f.id ? 'تم التحديث' : 'تمت الإضافة'); setF(EMPTY); router.refresh();
      }); }}>
        <header className="row"><h2 style={{ flex: 1 }}><Globe aria-hidden /> {f.id ? `تعديل: ${f.title}` : 'عنصر جديد'}</h2>{f.id && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setF(EMPTY)}><X aria-hidden /> إلغاء</button>}</header>
        <div className="field"><label htmlFor="g-code">الكود / الباركود *</label><input id="g-code" required dir="ltr" value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></div>
        <BarcodeScanner onCode={onCode} />
        <div className="grid-2">
          <div className="field"><label htmlFor="g-title">الاسم *</label><input id="g-title" required value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></div>
          <div className="field"><label htmlFor="g-cat">القسم</label><input id="g-cat" value={f.category} onChange={e => setF({ ...f, category: e.target.value })} /></div>
        </div>
        <div className="grid-2">
          <div className="field"><label htmlFor="g-author">تفاصيل / ماركة</label><input id="g-author" value={f.author} onChange={e => setF({ ...f, author: e.target.value })} /></div>
          <div className="field"><label htmlFor="g-price">السعر المقترح ($)</label><input id="g-price" type="number" min={0} step="0.01" value={f.price} onChange={e => setF({ ...f, price: e.target.value })} /></div>
        </div>
        <div className="field"><label htmlFor="g-desc">الوصف</label><input id="g-desc" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
        <ImageUploader label="الصورة" folder="global" max={1} value={f.image ? [f.image] : []} onChange={v => setF({ ...f, image: v[0] ?? '' })} />
        <button className="btn" disabled={pending}><Save aria-hidden /> حفظ في غلوبال</button>
      </form>
      <aside>
        <div className="search-box field"><Search aria-hidden /><input type="search" placeholder="بحث بالكود أو الاسم…" value={q} onChange={e => setQ(e.target.value)} aria-label="بحث" /></div>
        {list.length ? (
          <div className="list-group">
            {pg.items.map(g => (
              <div className="list-item" key={g.id}>
                <div className="up-item" style={{ width: 48, height: 48, flex: 'none' }}>{g.image ? <Img src={g.image} alt="" sizes="48px" /> : null}</div>
                <div style={{ flex: 1, minWidth: 0 }}><strong>{g.title}</strong><div className="hint"><span dir="ltr">{g.code}</span> · {g.category}{g.price != null ? ` · ${usd(g.price)}` : ''}</div></div>
                <button type="button" className="icon-btn icon-btn--plain" aria-label={`تعديل ${g.title}`} onClick={() => edit(g)}><Pencil /></button>
                <button type="button" className="icon-btn icon-btn--plain" aria-label={`حذف ${g.title}`} style={{ color: 'var(--bad)' }} onClick={() => confirm(`حذف «${g.title}» من غلوبال؟`) && start(async () => { const r = await deleteGlobalItemAction(g.id); if (r.ok) { toast('تم الحذف'); router.refresh(); } else toast(r.error, 'error'); })}><Trash2 /></button>
              </div>
            ))}
          </div>
        ) : <Empty icon={<Globe aria-hidden />} title="لا توجد عناصر" />}
        <PageButtons page={pg.page} pages={pg.pages} onPage={pg.setPage} label="صفحات غلوبال" />
      </aside>
    </div>
  );
}
