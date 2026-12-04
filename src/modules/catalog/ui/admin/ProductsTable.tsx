'use client';
import { useEffect, useRef, useState, useTransition, useOptimistic } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Pencil, Trash2, PackageSearch, ExternalLink } from 'lucide-react';
import { Img } from '@/shared/ui/Img';
import { Empty } from '@/shared/ui/Empty';
import { PinDialog } from '@/shared/ui/PinDialog';
import { useToast } from '@/shared/ui/Toast';
import { usd } from '@/shared/lib/text';
import { Pagination } from '@/shared/ui/Pagination';
import { deleteProductAction, setProductAvailableAction } from '../../server/actions';
import type { ProductRecord } from '../../domain/types';

type Filters = { store: string; q: string; stock: 'all' | 'in' | 'out'; cat: string };

/** One server-filtered page of products; filters live in the URL (?q=&stock=&cat=&page=). */
export function ProductsTable({ products, total, page, pages, cats, filters, canDelete }: {
  products: ProductRecord[]; total: number; page: number; pages: number; cats: string[]; filters: Filters; canDelete: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [q, setQ] = useState(filters.q);
  const [pending, start] = useTransition();
  const [navigating, nav] = useTransition();
  const [del, setDel] = useState<{ p: ProductRecord; error?: string } | null>(null);
  const [optimistic, setAvail] = useOptimistic(products, (list, u: { id: string; available: boolean }) => list.map(p => (p.id === u.id ? { ...p, available: u.available } : p)));
  const list = optimistic;
  const params = { store: filters.store, q: filters.q || undefined, stock: filters.stock === 'all' ? undefined : filters.stock, cat: filters.cat || undefined };

  const go = (over: Partial<Record<keyof typeof params, string | undefined>>) => {
    const u = new URLSearchParams();
    Object.entries({ ...params, ...over }).forEach(([k, v]) => v && u.set(k, v));
    nav(() => router.replace(`/admin/products?${u}`, { scroll: false }));
  };
  // Debounced search → URL (page resets to 1).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => go({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const toggle = (p: ProductRecord) => start(async () => {
    setAvail({ id: p.id, available: !p.available });
    const r = await setProductAvailableAction(p.id, !p.available);
    if (!r.ok) toast(r.error, 'error'); else router.refresh();
  });

  return (
    <div className="stack">
      <div className="grid-2" style={{ gridTemplateColumns: undefined }}>
        <div className="search-box field"><Search aria-hidden /><input type="search" placeholder="بحث بالاسم أو الباركود…" value={q} onChange={e => setQ(e.target.value)} aria-label="بحث" /></div>
        <div className="segmented" role="group" aria-label="المخزون" style={{ marginInlineStart: 0, justifySelf: 'start' }}>
          {(['all', 'in', 'out'] as const).map(s => <button key={s} type="button" aria-pressed={filters.stock === s} onClick={() => go({ stock: s === 'all' ? undefined : s })}>{s === 'all' ? 'الكل' : s === 'in' ? 'متوفر' : 'غير متوفر'}</button>)}
        </div>
      </div>
      {cats.length > 1 && (
        <div className="chips">
          <button type="button" className="chip" aria-pressed={!filters.cat} onClick={() => go({ cat: undefined })}>كل الأقسام</button>
          {cats.map(c => <button key={c} type="button" className="chip" aria-pressed={filters.cat === c} onClick={() => go({ cat: c })}>{c}</button>)}
        </div>
      )}
      <p className="hint" aria-live="polite">{total} منتج{pages > 1 ? ` · صفحة ${page} من ${pages}` : ''}{navigating ? ' · جارٍ التحميل…' : ''}</p>
      {list.length ? (
        <div className="table-wrap" style={{ opacity: navigating ? .6 : 1, transition: 'opacity .2s' }}>
          <table className="table">
            <thead><tr><th style={{ width: 64 }} /><th>المنتج</th><th>القسم</th><th>السعر</th><th>متوفر</th><th /></tr></thead>
            <tbody>
              {list.map(p => (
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
      <Pagination base="/admin/products" params={params} page={page} pages={pages} label="صفحات المنتجات" />
      <PinDialog open={!!del} title="حذف المنتج" description={`سيتم حذف «${del?.p.title ?? ''}».`} error={del?.error} busy={pending}
        onCancel={() => setDel(null)}
        onConfirm={pin => del && start(async () => {
          const r = await deleteProductAction(del.p.id, pin);
          if (r.ok) { setDel(null); toast('تم الحذف'); router.refresh(); } else setDel({ ...del, error: r.error });
        })} />
    </div>
  );
}
