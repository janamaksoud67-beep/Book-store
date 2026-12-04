'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Pencil, Plus, RotateCcw, Trash2, Save, CalendarDays, Palette as PaletteIcon } from 'lucide-react';
import { Dialog } from '@/shared/ui/Dialog';
import { useToast } from '@/shared/ui/Toast';
import { deleteThemeAction, saveScheduleAction, saveThemeAction } from '../../server/actions';
import { MONTHS_AR, PALETTE_KEYS, PALETTE_LABEL, type Palette, type ScheduleConfig, type SiteTheme } from '../../themes';

/** Small mock of the storefront painted with a palette, so admins see the result before saving. */
function Preview({ p, label }: { p: Palette; label?: string }) {
  return (
    <div className="th-preview" style={{ background: p.bg, color: p.text }} aria-label={label}>
      <div className="thp-bar" style={{ background: p.surface, borderColor: `${p.text}22` }}>
        <span className="thp-logo" style={{ background: p.primary }} /><span className="thp-line" style={{ background: `${p.text}cc` }} /><span className="thp-cart" style={{ background: p.primary }} />
      </div>
      <div className="thp-body">
        <span className="thp-pill" style={{ background: `${p.accent}29`, color: p.accent }}>{label ?? 'عرض'}</span>
        <span className="thp-h" style={{ background: p.text }} /><span className="thp-s" style={{ background: p.muted }} />
        <div className="thp-cards">
          {[0, 1].map(i => (
            <div key={i} className="thp-card" style={{ background: p.surface, borderColor: `${p.text}1f` }}>
              <span className="thp-img" style={{ background: `${p.primary}22` }} />
              <span className="thp-price" style={{ background: p.primary }} /><span className="thp-add" style={{ background: p.accent }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const blank = (base: SiteTheme): SiteTheme => ({ ...base, id: '', builtin: false, nameAr: '', nameEn: '', badgeAr: '', badgeEn: '', taglineAr: base.taglineAr, taglineEn: base.taglineEn });

export function ThemesManager({ themes, config, activeId }: { themes: SiteTheme[]; config: ScheduleConfig; activeId: string }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState<SiteTheme | null>(null);
  const [sched, setSched] = useState(config);
  const byId = new Map(themes.map(t => [t.id, t]));
  const active = byId.get(activeId) ?? themes[0];

  const saveSchedule = (next: ScheduleConfig, msg = 'تم الحفظ') => start(async () => {
    setSched(next);
    const r = await saveScheduleAction({ ...next, months: Object.fromEntries(Object.entries(next.months).map(([k, v]) => [String(k), v])) });
    if (r.ok) { toast(msg); router.refresh(); } else toast(r.error, 'error');
  });

  return (
    <div className="stack" style={{ gap: 24 }}>
      <section className="form-section th-live">
        <div className="th-live-info">
          <span className="kicker">الثيم الظاهر الآن على الموقع</span>
          <h2>{active.nameAr}</h2>
          <p className="hint">{sched.mode === 'auto' ? 'تلقائي حسب جدول الأشهر' : 'مثبّت يدوياً'}</p>
          <div className="segmented" role="group" aria-label="طريقة اختيار الثيم" style={{ marginInlineStart: 0 }}>
            <button type="button" aria-pressed={sched.mode === 'auto'} disabled={pending} onClick={() => saveSchedule({ ...sched, mode: 'auto' }, 'الثيم الآن تلقائي حسب الشهر')}>تلقائي حسب الشهر</button>
            <button type="button" aria-pressed={sched.mode !== 'auto'} disabled={pending} onClick={() => saveSchedule({ ...sched, mode: activeId }, 'تم تثبيت الثيم الحالي')}>تثبيت ثيم</button>
          </div>
          <div className="field" style={{ marginTop: 8 }}>
            <label htmlFor="welcome">عنوان الترحيب في الرئيسية (اختياري)</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input id="welcome" maxLength={120} value={sched.welcomeText} placeholder="أهلاً بك في فيحاء" onChange={e => setSched({ ...sched, welcomeText: e.target.value })} />
              <button type="button" className="btn btn--ghost" disabled={pending} onClick={() => saveSchedule(sched)}><Save aria-hidden /> حفظ</button>
            </div>
          </div>
        </div>
        <div className="th-live-previews"><Preview p={active.light} label="فاتح" /><Preview p={active.dark} label="داكن" /></div>
      </section>

      <section className="stack" style={{ gap: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="section-title" style={{ fontSize: 20 }}><PaletteIcon aria-hidden style={{ display: 'inline', width: 20, verticalAlign: '-3px' }} /> مكتبة الثيمات</h2>
          <button type="button" className="btn btn--sm" onClick={() => setEdit(blank(active))}><Plus aria-hidden /> ثيم جديد</button>
        </div>
        <div className="th-grid">
          {themes.map(t => (
            <article key={t.id} className={`th-card ${t.id === activeId ? 'is-active' : ''}`}>
              <Preview p={t.light} label={t.badgeAr || t.nameAr} />
              <div className="th-card-body">
                <div className="row" style={{ gap: 6 }}>
                  <strong style={{ flex: 1 }}>{t.nameAr}</strong>
                  {t.id === activeId && <span className="pill pill--ok"><Check aria-hidden /> فعّال</span>}
                  {!t.builtin && <span className="pill pill--muted">مخصص</span>}
                </div>
                <div className="th-swatches" aria-hidden>{PALETTE_KEYS.map(k => <span key={k} style={{ background: t.light[k] }} title={PALETTE_LABEL[k]} />)}</div>
                <div className="row" style={{ gap: 6 }}>
                  {t.id !== activeId && <button type="button" className="btn btn--sm" disabled={pending} onClick={() => saveSchedule({ ...sched, mode: t.id }, `تم تفعيل «${t.nameAr}»`)}>تفعيل</button>}
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEdit(t)}><Pencil aria-hidden /> تعديل</button>
                  {t.builtin
                    ? t.updatedAtMs ? <button type="button" className="btn btn--ghost btn--sm" disabled={pending} title="استعادة الألوان الأصلية" onClick={() => confirm(`استعادة «${t.nameAr}» إلى ألوانه الأصلية؟`) && start(async () => { const r = await deleteThemeAction(t.id); if (r.ok) { toast('تمت الاستعادة'); router.refresh(); } else toast(r.error, 'error'); })}><RotateCcw aria-hidden /></button> : null
                    : <button type="button" className="btn btn--danger-ghost btn--sm" aria-label={`حذف ${t.nameAr}`} disabled={pending} onClick={() => confirm(`حذف ثيم «${t.nameAr}»؟`) && start(async () => { const r = await deleteThemeAction(t.id); if (r.ok) { toast('تم الحذف'); router.refresh(); } else toast(r.error, 'error'); })}><Trash2 aria-hidden /></button>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="form-section">
        <header><h2><CalendarDays aria-hidden /> الجدول التلقائي</h2><p className="hint">عند اختيار «تلقائي حسب الشهر» يتغيّر الثيم وحده في بداية كل شهر.</p></header>
        <div className="th-months">
          {MONTHS_AR.map((m, i) => (
            <div className="field" key={m}>
              <label htmlFor={`m-${i}`}>{m}</label>
              <select id={`m-${i}`} value={sched.months[i + 1] ?? 'classic'} onChange={e => setSched({ ...sched, months: { ...sched.months, [i + 1]: e.target.value } })}>
                {themes.map(t => <option key={t.id} value={t.id}>{t.nameAr}</option>)}
              </select>
            </div>
          ))}
        </div>
        <button type="button" className="btn" style={{ justifySelf: 'start' }} disabled={pending} onClick={() => saveSchedule(sched, 'تم حفظ الجدول')}><Save aria-hidden /> حفظ الجدول</button>
      </section>

      <Dialog open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `تعديل: ${edit.nameAr}` : 'ثيم جديد'}>
        {edit && <ThemeEditor theme={edit} onDone={() => { setEdit(null); router.refresh(); }} />}
      </Dialog>
    </div>
  );
}

function ThemeEditor({ theme, onDone }: { theme: SiteTheme; onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState(theme);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const setColor = (k: keyof Palette, v: string) => setF(x => ({ ...x, [mode]: { ...x[mode], [k]: v } }));
  const text = (k: 'nameAr' | 'nameEn' | 'badgeAr' | 'badgeEn' | 'taglineAr' | 'taglineEn', label: string, max = 60, dir?: 'ltr') => (
    <div className="field"><label htmlFor={`te-${k}`}>{label}</label><input id={`te-${k}`} dir={dir} maxLength={max} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></div>
  );
  return (
    <form className="stack" style={{ gap: 14 }} onSubmit={e => { e.preventDefault(); setError(''); start(async () => {
      const r = await saveThemeAction({ id: f.id || undefined, nameAr: f.nameAr, nameEn: f.nameEn, badgeAr: f.badgeAr, badgeEn: f.badgeEn, taglineAr: f.taglineAr, taglineEn: f.taglineEn, light: f.light, dark: f.dark });
      if (r.ok) { toast('تم حفظ الثيم'); onDone(); } else setError(r.error);
    }); }}>
      <div className="grid-2">{text('nameAr', 'اسم الثيم *')}{text('nameEn', 'Name (English)', 60, 'ltr')}</div>
      <div className="grid-2">{text('badgeAr', 'شارة الرئيسية')}{text('badgeEn', 'Badge (English)', 60, 'ltr')}</div>
      {text('taglineAr', 'السطر تحت العنوان', 160)}
      {text('taglineEn', 'Tagline (English)', 160, 'ltr')}

      <div className="segmented" role="group" aria-label="الوضع" style={{ marginInlineStart: 0, justifySelf: 'start' }}>
        <button type="button" aria-pressed={mode === 'light'} onClick={() => setMode('light')}>ألوان الوضع الفاتح</button>
        <button type="button" aria-pressed={mode === 'dark'} onClick={() => setMode('dark')}>ألوان الوضع الداكن</button>
      </div>
      <div className="th-editor">
        <div className="th-colors">
          {PALETTE_KEYS.map(k => (
            <label key={k} className="th-color">
              <input type="color" value={f[mode][k]} onChange={e => setColor(k, e.target.value)} />
              <span><strong>{PALETTE_LABEL[k]}</strong><small dir="ltr">{f[mode][k].toUpperCase()}</small></span>
            </label>
          ))}
        </div>
        <Preview p={f[mode]} label={f.badgeAr || f.nameAr || 'معاينة'} />
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="btn" disabled={pending}><Save aria-hidden /> {pending ? 'جارٍ الحفظ…' : 'حفظ الثيم'}</button></div>
    </form>
  );
}
