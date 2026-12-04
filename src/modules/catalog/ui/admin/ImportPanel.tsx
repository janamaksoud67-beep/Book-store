'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Upload, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/shared/ui/Toast';
import { PinDialog } from '@/shared/ui/PinDialog';
import { arDigits, norm } from '@/shared/lib/text';
import { exportProductsAction, importProductsAction } from '../../server/actions';
import type { ImportRow } from '../../server/schemas';

const HEAD = ['القسم', 'الاسم', 'التفاصيل', 'الوصف', 'السعر', 'السعر قبل الخصم', 'متوفر', 'جديد', 'رابط الصورة', 'الباركود'];
const COLS: Record<string, string[]> = {
  category: ['القسم', 'الفئة', 'التصنيف', 'category', 'section'], title: ['الاسم', 'اسم المنتج', 'العنوان', 'عنوان الكتاب', 'المنتج', 'title', 'name', 'product'],
  author: ['التفاصيل', 'الكاتب', 'المؤلف', 'details', 'author', 'brand'], description: ['الوصف', 'description', 'desc'], price: ['السعر', 'price'],
  oldPrice: ['السعر قبل الخصم', 'السعر القديم', 'old price', 'oldprice', 'old_price', 'compare price'], available: ['متوفر', 'التوفر', 'available', 'in stock', 'stock'],
  isNew: ['جديد', 'new', 'isnew'], image: ['رابط الصورة', 'صورة', 'الصورة', 'image', 'image url', 'img'],
};
const MAP: Record<string, string> = {};
Object.entries(COLS).forEach(([k, arr]) => arr.forEach(a => { MAP[norm(a)] = k; }));
const toNum = (v: unknown) => { if (v === '' || v == null) return null; if (typeof v === 'number') return Number.isFinite(v) ? v : null; const n = parseFloat(arDigits(v).replace(/[^\d.,-]/g, '').replace(',', '.')); return Number.isNaN(n) ? null : n; };
const toBool = (v: unknown, d: boolean) => { const s = norm(v); if (!s) return d; if (['نعم', 'yes', 'y', 'true', '1', 'متوفر', 'صح'].includes(s)) return true; if (['لا', 'no', 'n', 'false', '0', 'غير متوفر', 'نفد'].includes(s)) return false; return d; };

function parseRows(json: Record<string, unknown>[]) {
  let skipped = 0;
  const rows: ImportRow[] = [];
  json.forEach(raw => {
    const r: Record<string, unknown> = {};
    Object.entries(raw).forEach(([k, v]) => { const f = MAP[norm(k)]; if (f && r[f] === undefined) r[f] = v; });
    const title = String(r.title ?? '').trim();
    if (!title) { if (Object.values(raw).some(v => String(v).trim())) skipped++; return; }
    const img = String(r.image ?? '').trim();
    rows.push({ category: String(r.category ?? '').trim() || 'عام', title, author: String(r.author ?? '').trim(), description: String(r.description ?? '').trim(), price: toNum(r.price), oldPrice: toNum(r.oldPrice) ?? 0, available: toBool(r.available, true), isNew: toBool(r.isNew, false), images: /^https?:\/\//i.test(img) ? [img] : [] });
  });
  return { rows, skipped };
}

export function ImportPanel({ stores, defaultStoreId, isSuperAdmin }: { stores: { id: string; name: string }[]; defaultStoreId: string; isSuperAdmin: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [storeId, setStoreId] = useState(defaultStoreId);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [msg, setMsg] = useState('');
  const [mode, setMode] = useState<'add' | 'replace'>('add');
  const [pin, setPin] = useState<{ error?: string } | null>(null);
  const [pending, start] = useTransition();
  const storeName = stores.find(s => s.id === storeId)?.name ?? 'store';

  const download = async (aoa: (string | number)[][], name: string) => {
    const X = await import('xlsx');
    const wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(aoa), 'products');
    X.writeFile(wb, name);
  };

  const onFile = async (f?: File) => {
    setRows([]); setMsg('');
    if (!f) return;
    setMsg('جارٍ قراءة الملف…');
    try {
      const X = await import('xlsx');
      const wb = X.read(await f.arrayBuffer(), { type: 'array' });
      const json = X.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true });
      const { rows, skipped } = parseRows(json);
      setRows(rows);
      setMsg(rows.length ? `تمت قراءة ${rows.length} منتج${skipped ? ` (تجاهل ${skipped} صف بدون اسم)` : ''}` : 'لم أجد صفوفاً صالحة.');
    } catch { setMsg('تعذّرت قراءة الملف.'); }
  };

  const doImport = (p?: string) => start(async () => {
    const r = await importProductsAction(storeId, rows, mode, p);
    if (!r.ok) { if (pin) setPin({ error: r.error }); else toast(r.error, 'error'); return; }
    setPin(null); setRows([]); setMsg(''); toast(`تم استيراد ${r.data.count} منتج`); router.refresh();
  });

  return (
    <div className="form-layout">
      <section className="form-section">
        <header><h2><Upload aria-hidden /> استيراد من Excel</h2><p className="hint">الأعمدة: {HEAD.slice(0, 9).join('، ')}. الصفوف بدون اسم تُتجاهل.</p></header>
        <div className="field"><label htmlFor="x-store">المتجر</label><select id="x-store" value={storeId} onChange={e => setStoreId(e.target.value)}>{stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <label className="up-add" style={{ aspectRatio: 'auto', minHeight: 120 }}>
          <FileSpreadsheet aria-hidden /> اختر ملف Excel / CSV
          <input type="file" accept=".xlsx,.xls,.csv" hidden onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {msg && <p className="hint" role="status">{msg}</p>}
        <div className="segmented" role="group" aria-label="طريقة الاستيراد" style={{ marginInlineStart: 0, justifySelf: 'start' }}>
          <button type="button" aria-pressed={mode === 'add'} onClick={() => setMode('add')}>إضافة إلى الموجود</button>
          {isSuperAdmin && <button type="button" aria-pressed={mode === 'replace'} onClick={() => setMode('replace')}>استبدال الكل</button>}
        </div>
        <button type="button" className="btn btn--lg" disabled={!rows.length || pending} onClick={() => (mode === 'replace' ? setPin({}) : doImport())}>
          <Upload aria-hidden /> {pending ? 'جارٍ الاستيراد…' : `استيراد ${rows.length || ''} منتج`}
        </button>
      </section>
      <aside>
        <section className="form-section">
          <header><h2><Download aria-hidden /> تحميل</h2></header>
          <button type="button" className="btn btn--ghost" onClick={() => download([HEAD, ['لوحات', 'اسم المنتج', 'تفاصيل', 'وصف قصير', 25, 35, 'نعم', 'نعم', '', '']], 'fayhaa-template.xlsx')}>قالب فارغ</button>
          <button type="button" className="btn btn--ghost" disabled={pending} onClick={() => start(async () => {
            const r = await exportProductsAction(storeId);
            if (!r.ok) return toast(r.error, 'error');
            if (!r.data.length) return toast('لا توجد منتجات للتصدير', 'error');
            await download([HEAD, ...r.data], `${storeName.replace(/[\\/:*?"<>|]/g, '')}-products.xlsx`);
          })}>تصدير منتجات «{storeName}»</button>
        </section>
      </aside>
      <PinDialog open={!!pin} title="استبدال كل المنتجات" description={`سيتم حذف كل منتجات «${storeName}» واستبدالها بمحتوى الملف.`} error={pin?.error} busy={pending} onCancel={() => setPin(null)} onConfirm={p => doImport(p)} />
    </div>
  );
}
