'use client';
import { useDeferredValue, useMemo, useState, useTransition, useOptimistic } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Pencil, Trash2, PackageSearch, ExternalLink } from 'lucide-react';
import { Img } from '@/shared/ui/Img';
import { Empty } from '@/shared/ui/Empty';
import { PinDialog } from '@/shared/ui/PinDialog';
import { useToast } from '@/shared/ui/Toast';
import { norm, usd } from '@/shared/lib/text';
import { deleteProductAction, setProductAvailableAction } from '../../server/actions';
import type { ProductRecord } from '../../domain/types';

const PAGE = 60;

export function ProductsTable({ products, canDelete }: { products: ProductRecord[]; canDelete: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [stock, setStock] = useState<'all' | 'in' | 'out'>('all');
  const [limit, setLimit] = useState(PAGE);
  const [pending, start] = useTransition();
  const [del, setDel] = useState<{ p: ProductRecord; error?: string } | null>(null);
  const [optimistic, setAvail] = useOptimistic(products, (list, u: { id: string; available: boolean }) => list.map(p => (p.id === u.id ? { ...p, available: u.available } : p)));
  const dq = useDeferredValue(q);
  const cats = useMemo(() => ['all', ...new Set(products.map(p => p.category))], [products]);
  const list = useMemo(() => {
    const nq = norm(dq);
    return optimistic.filter(p => (cat === 'all' || p.category === cat) && (stock === 'all' || (stock === 'in') === p.available) && (!nq || norm(`${p.title} ${p.author} ${p.barcode} ${p.category}`).includes(nq)));
  }, [optimistic, cat, stock, dq]);

  const toggle = (p: ProductRecord) => start(async () => {
    setAvail({ id: p.id, available: !p.available });
    const r = await setProductAvailableAction(p.id, !p.available);
    if (!r.ok) toast(r.error, 'error'); else router.refresh();
  });

  return (
    <div className="stack">
      <div className="grid-2" style={{ gridTemplateColumns: undefined }}>
        <div className="search-box field"><Search aria-hidden /><input type="search" placeholder="بحث بالاسم أو الباركود…" value={q} onChange={e => { setQ(e.target.value); setLimit(PAGE); }} aria-label="بحث" /></div>
        <div className="segmented" role="group" aria-label="المخزون" style={{ marginInlineStart: 0, justifySelf: 'start' }}>
          {(['all', 'in', 'out'] as const).map(s => <button key={s} type="button" aria-pressed={stock === s} onClick={() => setStock(s)}>{s === 'all' ? 'الكل' : s === 'in' ? 'متوفر' : 'غير متوفر'}</button>)}
        </div>
      </div>
      {cats.length > 2 && <div className="chips">{cats.map(c => <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === 'all' ? 'كل الأقسام' : c}</button>)}</div>}
      <p className="hint">{list.length} منتج</p>
      {list.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th style={{ width: 64 }} /><th>المنتج</th><th>القسم</th><th>السعر</th><th>متوفر</th><th /></tr></thead>
            <tbody>
              {list.slice(0, limit).map(p => (
                <tr key={p.id}>
                  <td data-cell="thumb"><div className="thumb">{p.images[0] ? <Img src={p.images[0]} alt="" sizes="48px" /> : p.title.slice(0, 2)}</div></td>
                  <td data-cell="main"><strong>{p.title}</strong>{p.isNew && <> <span className="pill pill--primary">جديد</span></>}<div className="hint">{p.author || p.barcode}</div></td>
                  <td data-cell="extra">{p.category}</td>
                  <td data-cell="actions" className="num" style={{ fontWeight: 700 }}>{p.price == null ? <span className="hint">عند التأكيد</span> : usd(p.price)}</td>
                  <td data-cell="toggle"><label className="switch" title={p.available ? 'متوفر' : 'غير متوفر'}><input type="checkbox" checked={p.available} onChange={() => toggle(p)} aria-label={`توفر ${p.title}`} /><span /></label></td>
                  <td data-cell="actions">
                    <div className="actions">
                      <Link className="btn btn--ghost btn--sm" href={`/admin/products/${p.id}`}><Pencil aria-hidden /> تعديل</Link>
                      <Link className="btn btn--ghost btn--sm" href={`/products/${p.id}`} target="_blank" aria-label="عرض في المتجر"><ExternalLink aria-hidden /></Link>
                      {canDelete && <button type="button" className="btn btn--danger-ghost btn--sm" aria-label={`حذف ${p.title}`} onClick={() => setDel({ p })}><Trash2 aria-hidden /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty icon={<PackageSearch aria-hidden />} title="لا توجد منتجات مطابقة" />}
      {list.length > limit && <button type="button" className="btn btn--ghost" style={{ justifySelf: 'center' }} onClick={() => setLimit(l => l + PAGE)}>عرض المزيد</button>}
      <PinDialog open={!!del} title="حذف المنتج" description={`سيتم حذف «${del?.p.title ?? ''}».`} error={del?.error} busy={pending}
        onCancel={() => setDel(null)}
        onConfirm={pin => del && start(async () => {
          const r = await deleteProductAction(del.p.id, pin);
          if (r.ok) { setDel(null); toast('تم الحذف'); router.refresh(); } else setDel({ ...del, error: r.error });
        })} />
    </div>
  );
}
