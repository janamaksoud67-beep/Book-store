'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Package, Tag, Save, Trash2, Search, Barcode } from 'lucide-react';
import { useToast } from '@/shared/ui/Toast';
import { PinDialog } from '@/shared/ui/PinDialog';
import { deleteProductAction, lookupGlobalAction, saveProductAction } from '../../server/actions';
import type { ProductRecord } from '../../domain/types';
import { ImageUploader } from './ImageUploader';
import { BarcodeScanner } from './BarcodeScanner';

type Form = { id?: string; storeId: string; barcode: string; category: string; title: string; author: string; description: string; price: string; oldPrice: string; available: boolean; isNew: boolean; images: string[] };

export function ProductForm({ product, stores, categories, defaultStoreId, isSuperAdmin }: {
  product: ProductRecord | null; stores: { id: string; name: string }[]; categories: Record<string, string[]>; defaultStoreId: string; isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [del, setDel] = useState<{ error?: string } | null>(null);
  const [f, setF] = useState<Form>({
    id: product?.id, storeId: product?.storeId ?? defaultStoreId, barcode: product?.barcode ?? '', category: product?.category ?? '', title: product?.title ?? '',
    author: product?.author ?? '', description: product?.description ?? '', price: product?.price == null ? '' : String(product.price),
    oldPrice: product?.oldPrice ? String(product.oldPrice) : '', available: product?.available ?? true, isNew: product?.isNew ?? false, images: product?.images ?? [],
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(x => ({ ...x, [k]: v }));

  const lookup = (code: string, quiet = false) => start(async () => {
    const r = await lookupGlobalAction(code);
    if (!r.ok || !r.data) { if (!quiet) toast('لم يُعثر على هذا الكود في غلوبال', 'error'); return; }
    const g = r.data;
    setF(x => ({ ...x, barcode: g.code, category: g.category || x.category, title: g.title, author: g.author, description: g.description, price: g.price == null ? x.price : String(g.price), images: g.image && !x.images.length ? [g.image] : x.images }));
    toast(`تم جلب «${g.title}» من غلوبال`);
  });

  const save = (andNew: boolean) => start(async () => {
    setError('');
    const r = await saveProductAction({ ...f, price: f.price === '' ? null : Number(f.price), oldPrice: f.oldPrice === '' ? 0 : Number(f.oldPrice), images: f.images.filter(i => !i.startsWith('/api/img/g/')) });
    if (!r.ok) { setError(r.error); toast(r.error, 'error'); return; }
    toast('تم حفظ المنتج');
    if (andNew) { setF(x => ({ ...x, id: undefined, barcode: '', title: '', author: '', description: '', price: '', oldPrice: '', images: [], isNew: false })); router.replace(`/admin/products/new?store=${f.storeId}`); }
    else router.replace(`/admin/products?store=${f.storeId}`);
  });

  return (
    <form className="stack" style={{ gap: 16 }} onSubmit={e => { e.preventDefault(); save(false); }}>
      <div className="form-layout">
        <div className="stack" style={{ gap: 16 }}>
          <section className="form-section">
            <header><h2><Package aria-hidden /> المنتج</h2></header>
            <div className="field"><label htmlFor="p-store">المتجر</label>
              <select id="p-store" value={f.storeId} onChange={e => set('storeId', e.target.value)}>{stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="p-title">الاسم *</label><input id="p-title" required maxLength={200} value={f.title} onChange={e => set('title', e.target.value)} /></div>
            <div className="grid-2">
              <div className="field"><label htmlFor="p-cat">القسم</label><input id="p-cat" list="p-cats" maxLength={80} placeholder="اكتب قسماً جديداً أو اختر" value={f.category} onChange={e => set('category', e.target.value)} />
                <datalist id="p-cats">{(categories[f.storeId] ?? []).map(c => <option key={c} value={c} />)}</datalist></div>
              <div className="field"><label htmlFor="p-author">تفاصيل / الكاتب / الماركة</label><input id="p-author" maxLength={200} value={f.author} onChange={e => set('author', e.target.value)} /></div>
            </div>
            <div className="field"><label htmlFor="p-desc">الوصف</label><textarea id="p-desc" rows={4} maxLength={4000} value={f.description} onChange={e => set('description', e.target.value)} /></div>
            <ImageUploader value={f.images} onChange={v => set('images', v)} />
          </section>
        </div>
        <aside>
          <section className="form-section">
            <header><h2><Tag aria-hidden /> السعر والتوفر</h2></header>
            <div className="grid-2">
              <div className="field"><label htmlFor="p-price">السعر ($)</label><input id="p-price" type="number" min={0} step="0.01" inputMode="decimal" placeholder="فارغ = عند التأكيد" value={f.price} onChange={e => set('price', e.target.value)} /></div>
              <div className="field"><label htmlFor="p-old">قبل الخصم ($)</label><input id="p-old" type="number" min={0} step="0.01" inputMode="decimal" value={f.oldPrice} onChange={e => set('oldPrice', e.target.value)} /></div>
            </div>
            <label className="check"><input type="checkbox" checked={f.available} onChange={e => set('available', e.target.checked)} /> متوفر في المخزون</label>
            <label className="check"><input type="checkbox" checked={f.isNew} onChange={e => set('isNew', e.target.checked)} /> شارة «جديد»</label>
          </section>
          <section className="form-section">
            <header><h2><Barcode aria-hidden /> الباركود</h2><p className="hint">امسح الباركود لجلب البيانات من قسم غلوبال تلقائياً.</p></header>
            <div className="row" style={{ alignItems: 'end' }}>
              <div className="field" style={{ flex: 1 }}><label htmlFor="p-code">الكود</label><input id="p-code" dir="ltr" maxLength={80} value={f.barcode} onChange={e => set('barcode', e.target.value)} /></div>
              <button type="button" className="btn btn--soft" disabled={!f.barcode || pending} onClick={() => lookup(f.barcode)}><Search aria-hidden /> جلب</button>
            </div>
            <BarcodeScanner onCode={code => { set('barcode', code); lookup(code, true); }} />
          </section>
          {product && isSuperAdmin && <button type="button" className="btn btn--danger-ghost" onClick={() => setDel({})}><Trash2 aria-hidden /> حذف المنتج</button>}
        </aside>
      </div>
      <div className="save-bar">
        {error && <span className="error-text" role="alert">{error}</span>}
        <span className="spacer" />
        {!product && <button type="button" className="btn btn--ghost hide-mobile" disabled={pending} onClick={() => save(true)}>حفظ وإضافة آخر</button>}
        <button className="btn" disabled={pending}><Save aria-hidden /> {pending ? 'جارٍ الحفظ…' : 'حفظ'}</button>
      </div>
      <PinDialog open={!!del} title="حذف المنتج" description={`سيتم حذف «${product?.title ?? ''}». يمكن الاستعادة من سجل التعديلات.`} error={del?.error} busy={pending}
        onCancel={() => setDel(null)}
        onConfirm={pin => start(async () => {
          const r = await deleteProductAction(product!.id, pin);
          if (r.ok) { toast('تم الحذف'); router.replace(`/admin/products?store=${f.storeId}`); } else setDel({ error: r.error });
        })} />
    </form>
  );
}
