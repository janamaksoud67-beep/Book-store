'use client';
import { useState, useTransition } from 'react';
import { Send } from 'lucide-react';
import { submitContactAction } from '@/modules/inbox/actions';
import { useProfile } from '@/modules/ordering/client';
import { useToast } from '@/shared/ui/Toast';
import { t, type Lang } from '@/shared/i18n/dict';

export function ContactForm({ lang }: { lang: Lang }) {
  const d = t(lang);
  const toast = useToast();
  const profile = useProfile();
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  if (sent) return <div className="success-box">{d.sentOk}</div>;
  return (
    <form
      className="card card-pad stack"
      onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        start(async () => {
          const r = await submitContactAction({ name: String(f.get('name')), phone: String(f.get('phone') ?? ''), message: String(f.get('message')), website: String(f.get('website') ?? '') });
          if (r.ok) { setSent(true); toast(d.sentOk); } else setErr(r.error);
        });
      }}
    >
      <div className="field"><label htmlFor="c-name">{d.name}</label><input id="c-name" name="name" required maxLength={80} defaultValue={profile.name} autoComplete="name" /></div>
      <div className="field"><label htmlFor="c-phone">{d.phone}</label><input id="c-phone" name="phone" type="tel" dir="ltr" maxLength={30} defaultValue={profile.phone} autoComplete="tel" /></div>
      <div className="field"><label htmlFor="c-msg">{d.message}</label><textarea id="c-msg" name="message" required minLength={3} maxLength={2000} rows={5} /></div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hp-field" />
      {err && <p className="error-text" role="alert">{err}</p>}
      <button className="btn btn--lg" disabled={pending}><Send aria-hidden /> {pending ? d.sending : d.send}</button>
    </form>
  );
}
