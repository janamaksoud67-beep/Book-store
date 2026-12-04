'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, Save, ExternalLink } from 'lucide-react';
import { useToast } from '@/shared/ui/Toast';
import { saveContentAction } from '../../server/actions';
import { CONTENT_GROUPS, type ContentField, type ContentValues } from '../../content';

const PREVIEW: Record<string, string> = { about: '/about', contact: '/contact', home: '/', footer: '/' };

export function ContentEditor({ values }: { values: ContentValues }) {
  const toast = useToast();
  const router = useRouter();
  const [group, setGroup] = useState(CONTENT_GROUPS[0].id);
  const [v, setV] = useState<ContentValues>(() => Object.fromEntries(CONTENT_GROUPS.flatMap(g => g.fields).map(f => [f.key, values[f.key] ?? f.def])));
  const [pending, start] = useTransition();
  const g = CONTENT_GROUPS.find(x => x.id === group)!;
  const set = (key: string, lang: 'ar' | 'en', val: string) => setV(x => ({ ...x, [key]: { ...x[key], [lang]: val } }));

  const input = (f: ContentField, lang: 'ar' | 'en') => {
    const id = `c-${f.key}-${lang}`;
    const common = { id, value: v[f.key]?.[lang] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(f.key, lang, e.target.value), dir: lang === 'en' || f.type === 'url' ? 'ltr' as const : 'rtl' as const };
    return f.type === 'textarea' ? <textarea {...common} rows={4} /> : <input {...common} type={f.type === 'url' ? 'url' : 'text'} />;
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="chips" role="group" aria-label="أقسام المحتوى">
        {CONTENT_GROUPS.map(x => <button key={x.id} type="button" className="chip" aria-pressed={x.id === group} onClick={() => setGroup(x.id)}>{x.label}</button>)}
      </div>
      <form className="form-section" onSubmit={e => { e.preventDefault(); start(async () => {
        const r = await saveContentAction(Object.fromEntries(g.fields.map(f => [f.key, v[f.key]])));
        if (r.ok) { toast('تم حفظ المحتوى'); router.refresh(); } else toast(r.error, 'error');
      }); }}>
        <header className="row" style={{ justifyContent: 'space-between' }}>
          <div><h2>{g.label}</h2>{g.hint && <p className="hint">{g.hint}</p>}</div>
          <a className="btn btn--ghost btn--sm" href={PREVIEW[g.id]} target="_blank" rel="noreferrer"><ExternalLink aria-hidden /> معاينة</a>
        </header>
        {g.fields.map(f => (
          <div key={f.key} className="content-field">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="label">{f.label}</span>
              {f.type !== 'toggle' && <button type="button" className="btn btn--ghost btn--sm" title="استعادة النص الافتراضي" onClick={() => setV(x => ({ ...x, [f.key]: f.def }))}><RotateCcw aria-hidden /> افتراضي</button>}
            </div>
            {f.type === 'toggle' ? (
              <label className="check"><input type="checkbox" checked={v[f.key]?.ar === '1'} onChange={e => setV(x => ({ ...x, [f.key]: { ar: e.target.checked ? '1' : '0', en: e.target.checked ? '1' : '0' } }))} /> مفعّل</label>
            ) : f.bilingual ? (
              <div className="grid-2">
                <div className="field"><label htmlFor={`c-${f.key}-ar`} className="hint">العربية</label>{input(f, 'ar')}</div>
                <div className="field"><label htmlFor={`c-${f.key}-en`} className="hint">English</label>{input(f, 'en')}</div>
              </div>
            ) : <div className="field">{input(f, 'ar')}</div>}
          </div>
        ))}
        <div className="save-bar"><button className="btn btn--lg" disabled={pending} style={{ flex: 1 }}><Save aria-hidden /> {pending ? 'جارٍ الحفظ…' : `حفظ «${g.label}»`}</button></div>
      </form>
    </div>
  );
}
