'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Store, Clock, Truck, Users, Palette, CreditCard, Eye, Save, Trash2, Plus, X, MapPinned } from 'lucide-react';
import { useToast } from '@/shared/ui/Toast';
import { PinDialog } from '@/shared/ui/PinDialog';
import { addMonthsClamped, toDateInput } from '@/shared/lib/time';
import { usd } from '@/shared/lib/text';
import { SITE } from '@/shared/config/site';
import { deleteStoreAction, saveStoreAction } from '../../server/actions';
import type { StoreInput } from '../../server/schemas';
import { DEFAULT_TRIPOLI_ZONES } from '../../domain/delivery';
import type { StoreRecord } from '../../domain/types';
import { ImageUploader } from './ImageUploader';

type Form = Required<Omit<StoreInput, 'id'>> & { id?: string };

const fromRecord = (s: StoreRecord | null): Form => ({
  id: s?.id, name: s?.name ?? '', type: s?.type ?? '', meta: s?.meta ?? '', description: s?.description ?? '', image: s?.image ?? '',
  hidden: s?.hidden ?? false, active: s?.active ?? true, statusMode: s?.statusMode ?? 'open', openTime: s?.openTime || '09:00', closeTime: s?.closeTime || '22:00',
  defaultDeliveryFee: s?.defaultDeliveryFee ?? 0, deliveryZones: s?.deliveryZones ?? [], ownerEmail: s?.ownerEmail ?? '', pickerEmail: s?.pickerEmail ?? '',
  driverEmail: s?.driverEmail ?? '', theme: s?.theme ?? 'light', lang: s?.lang ?? 'ar', viewSize: s?.viewSize ?? 'large', whatsapp: s?.whatsapp ?? '',
  subEnabled: s?.subEnabled ?? false, subFee: s?.subFee ?? SITE.defaultSubFee, subPaidDate: s?.subPaidDate || toDateInput(s?.subPaidDateMs),
  subDueDate: s?.subDueDate || toDateInput(s?.subDueDateMs), adminOverride: s?.adminOverride ?? 'auto',
});

export function StoreForm({ store, isSuperAdmin }: { store: StoreRecord | null; isSuperAdmin: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState<Form>(() => fromRecord(store));
  const [zone, setZone] = useState({ area: '', fee: '' });
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [del, setDel] = useState<{ error?: string } | null>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(x => ({ ...x, [k]: v }));

  const save = () => start(async () => {
    setError('');
    const r = await saveStoreAction(f);
    if (!r.ok) { setError(r.error); toast(r.error, 'error'); return; }
    toast('تم حفظ المتجر');
    if (!f.id) router.replace(`/admin/stores/${r.data.id}`); else router.refresh();
  });

  const addZone = () => {
    const fee = Number(zone.fee);
    if (!zone.area.trim() || !Number.isFinite(fee) || fee < 0) return toast('أدخل اسم المنطقة وسعراً صحيحاً', 'error');
    set('deliveryZones', [...f.deliveryZones.filter(z => z.area !== zone.area.trim()), { area: zone.area.trim(), fee }]);
    setZone({ area: '', fee: '' });
  };

  return (
    <form className="stack" style={{ gap: 16 }} onSubmit={e => { e.preventDefault(); save(); }}>
      <div className="form-layout">
        <div className="stack" style={{ gap: 16 }}>
          <section className="form-section">
            <header><h2><Store aria-hidden /> بيانات المتجر</h2></header>
            <div className="grid-2">
              <div className="field"><label htmlFor="s-name">اسم المتجر *</label><input id="s-name" required maxLength={120} value={f.name} onChange={e => set('name', e.target.value)} /></div>
              <div className="field"><label htmlFor="s-type">التصنيف</label><input id="s-type" maxLength={120} placeholder="سوبرماركت، مطعم، مكتبة…" value={f.type} onChange={e => set('type', e.target.value)} /></div>
            </div>
            <div className="field"><label htmlFor="s-meta">سطر مختصر (مدة التوصيل…)</label><input id="s-meta" maxLength={200} value={f.meta} onChange={e => set('meta', e.target.value)} /></div>
            <div className="field"><label htmlFor="s-desc">الوصف</label><textarea id="s-desc" maxLength={2000} value={f.description} onChange={e => set('description', e.target.value)} /></div>
            <ImageUploader label="صورة الغلاف" folder="stores" max={1} value={f.image ? [f.image] : []} onChange={v => set('image', v[0] ?? '')} />
          </section>

          <section className="form-section">
            <header><h2><Clock aria-hidden /> التشغيل والمواعيد</h2><p className="hint">يُحسب الفتح والإغلاق تلقائياً حسب توقيت بيروت.</p></header>
            <div className="field">
              <label htmlFor="s-mode">حالة المتجر</label>
              <select id="s-mode" value={f.statusMode} onChange={e => set('statusMode', e.target.value as Form['statusMode'])}>
                <option value="open">مفتوح دائماً</option><option value="hours">مواعيد محددة</option><option value="soon">سيفتح قريباً</option><option value="closed">مغلق</option>
              </select>
            </div>
            {f.statusMode !== 'soon' && (
              <div className="grid-2">
                <div className="field"><label htmlFor="s-open">يفتح الساعة</label><input id="s-open" type="time" value={f.openTime} onChange={e => set('openTime', e.target.value)} /></div>
                <div className="field"><label htmlFor="s-close">يغلق الساعة</label><input id="s-close" type="time" value={f.closeTime} onChange={e => set('closeTime', e.target.value)} /></div>
              </div>
            )}
          </section>

          <section className="form-section">
            <header><h2><Truck aria-hidden /> التوصيل</h2><p className="hint">تُطابق المنطقة التي يكتبها الزبون مع القائمة؛ وإلا تُطبّق الرسوم الافتراضية.</p></header>
            <div className="field"><label htmlFor="s-def">الرسوم الافتراضية ($)</label><input id="s-def" type="number" min={0} step="0.25" inputMode="decimal" value={Number(f.defaultDeliveryFee)} onChange={e => set('defaultDeliveryFee', Number(e.target.value))} /></div>
            <div className="zone-list">
              {f.deliveryZones.map(z => (
                <div className="zone-item" key={z.area}><span style={{ flex: 1 }}>{z.area}</span><strong className="num">{usd(z.fee)}</strong>
                  <button type="button" className="icon-btn icon-btn--plain" aria-label={`حذف ${z.area}`} onClick={() => set('deliveryZones', f.deliveryZones.filter(x => x.area !== z.area))}><X /></button></div>
              ))}
              {!f.deliveryZones.length && <p className="hint">لا توجد مناطق مخصصة.</p>}
            </div>
            <div className="row" style={{ alignItems: 'end' }}>
              <div className="field" style={{ flex: 2, minWidth: 140 }}><label htmlFor="z-a">المنطقة</label><input id="z-a" value={zone.area} onChange={e => setZone({ ...zone, area: e.target.value })} /></div>
              <div className="field" style={{ flex: 1, minWidth: 90 }}><label htmlFor="z-f">السعر $</label><input id="z-f" type="number" min={0} step="0.25" inputMode="decimal" value={zone.fee} onChange={e => setZone({ ...zone, fee: e.target.value })} /></div>
              <button type="button" className="btn btn--soft" onClick={addZone}><Plus aria-hidden /> إضافة</button>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" style={{ justifySelf: 'start' }}
              onClick={() => set('deliveryZones', [...f.deliveryZones, ...DEFAULT_TRIPOLI_ZONES.filter(d => !f.deliveryZones.some(z => z.area === d.area))])}>
              <MapPinned aria-hidden /> تعبئة مناطق طرابلس المقترحة
            </button>
          </section>

          <section className="form-section">
            <header><h2><Users aria-hidden /> الفريق</h2><p className="hint">يدخل كل شخص ببريده وكلمة مروره في Firebase. الصلاحيات تُحدّث خلال 5 دقائق.</p></header>
            <div className="field"><label htmlFor="s-owner">صاحب المتجر</label><input id="s-owner" type="email" dir="ltr" disabled={!isSuperAdmin} value={f.ownerEmail} onChange={e => set('ownerEmail', e.target.value)} /></div>
            <div className="grid-2">
              <div className="field"><label htmlFor="s-picker">البيكر (تحضير)</label><input id="s-picker" type="email" dir="ltr" value={f.pickerEmail} onChange={e => set('pickerEmail', e.target.value)} /></div>
              <div className="field"><label htmlFor="s-driver">الدرايفر (توصيل)</label><input id="s-driver" type="email" dir="ltr" value={f.driverEmail} onChange={e => set('driverEmail', e.target.value)} /></div>
            </div>
          </section>
        </div>

        <aside>
          <section className="form-section">
            <header><h2><Eye aria-hidden /> الظهور</h2></header>
            <label className="check"><input type="checkbox" checked={f.hidden} onChange={e => set('hidden', e.target.checked)} /> إخفاء المتجر مؤقتاً عن الزبائن</label>
            {isSuperAdmin && <label className="check"><input type="checkbox" checked={f.active} onChange={e => set('active', e.target.checked)} /> متجر نشط على المنصة</label>}
          </section>

          <section className="form-section">
            <header><h2><Palette aria-hidden /> المظهر والتواصل</h2></header>
            <div className="grid-2">
              <div className="field"><label htmlFor="s-theme">المظهر</label><select id="s-theme" value={f.theme} onChange={e => set('theme', e.target.value as Form['theme'])}><option value="light">فاتح</option><option value="dark">داكن</option></select></div>
              <div className="field"><label htmlFor="s-lang">اللغة</label><select id="s-lang" value={f.lang} onChange={e => set('lang', e.target.value as Form['lang'])}><option value="ar">العربية</option><option value="en">English</option></select></div>
            </div>
            <div className="field"><label htmlFor="s-view">عرض المنتجات</label>
              <select id="s-view" value={f.viewSize} onChange={e => set('viewSize', e.target.value as Form['viewSize'])}>
                <option value="large">كبير 4:5 (كتب، لوحات)</option><option value="medium">متوسط 1:1</option><option value="small">صغير (سوبرماركت)</option><option value="list">قائمة</option>
              </select>
            </div>
            <div className="field"><label htmlFor="s-wa">واتساب المتجر</label><input id="s-wa" type="tel" dir="ltr" placeholder="96181400899" value={f.whatsapp} onChange={e => set('whatsapp', e.target.value)} /></div>
          </section>

          {isSuperAdmin && (
            <section className="form-section">
              <header><h2><CreditCard aria-hidden /> الاشتراك الشهري</h2><p className="hint">عند انتهاء الاشتراك يُغلق المتجر تلقائياً.</p></header>
              <label className="check"><input type="checkbox" checked={f.subEnabled} onChange={e => set('subEnabled', e.target.checked)} /> تفعيل الاشتراك</label>
              <div className="grid-2">
                <div className="field"><label htmlFor="s-fee">القيمة ($)</label><input id="s-fee" type="number" min={0} step="0.5" value={Number(f.subFee)} onChange={e => set('subFee', Number(e.target.value))} /></div>
                <div className="field"><label htmlFor="s-ovr">تحكم الأدمن</label>
                  <select id="s-ovr" value={f.adminOverride} onChange={e => set('adminOverride', e.target.value as Form['adminOverride'])}><option value="auto">تلقائي</option><option value="force_open">إجبار الفتح</option><option value="force_closed">إجبار الإغلاق</option></select>
                </div>
              </div>
              <div className="grid-2">
                <div className="field"><label htmlFor="s-paid">تاريخ الدفع</label><input id="s-paid" type="date" value={f.subPaidDate} onChange={e => set('subPaidDate', e.target.value)} /></div>
                <div className="field"><label htmlFor="s-due">ينتهي في</label><input id="s-due" type="date" value={f.subDueDate} onChange={e => set('subDueDate', e.target.value)} /></div>
              </div>
              <button type="button" className="btn btn--soft btn--sm" onClick={() => {
                const now = new Date();
                setF(x => ({ ...x, subEnabled: true, adminOverride: 'auto', subPaidDate: toDateInput(now.getTime()), subDueDate: toDateInput(addMonthsClamped(now, 1).getTime()) }));
              }}>تأكيد دفع شهر من اليوم</button>
            </section>
          )}

          {isSuperAdmin && store && (
            <button type="button" className="btn btn--danger-ghost" onClick={() => setDel({})}><Trash2 aria-hidden /> حذف المتجر وكل منتجاته</button>
          )}
        </aside>
      </div>

      <div className="save-bar">
        {error && <span className="error-text" role="alert" style={{ flex: 1 }}>{error}</span>}
        <span className="spacer" />
        <button type="button" className="btn btn--ghost" onClick={() => router.back()}>إلغاء</button>
        <button className="btn" disabled={pending}><Save aria-hidden /> {pending ? 'جارٍ الحفظ…' : 'حفظ المتجر'}</button>
      </div>

      <PinDialog
        open={!!del} title="حذف المتجر" description={`سيتم حذف «${store?.name ?? ''}» وكل منتجاته. يمكن الاستعادة من سجل التعديلات.`} error={del?.error} busy={pending}
        onCancel={() => setDel(null)}
        onConfirm={pin => start(async () => {
          const r = await deleteStoreAction(store!.id, pin);
          if (r.ok) { toast('تم حذف المتجر'); router.replace('/admin/stores'); } else setDel({ error: r.error });
        })}
      />
    </form>
  );
}
