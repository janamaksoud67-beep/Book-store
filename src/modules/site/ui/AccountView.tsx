'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Info, MessageSquare, LogIn, Package, ChevronRight, MessageCircle } from 'lucide-react';
import { saveProfile, useProfile } from '@/modules/ordering/client';
import { useToast } from '@/shared/ui/Toast';
import { SITE } from '@/shared/config/site';
import { t, type Lang, type Theme } from '@/shared/i18n/dict';
import { setPref } from './prefs';

export function AccountView({ lang, theme }: { lang: Lang; theme: Theme }) {
  const d = t(lang);
  const toast = useToast();
  const router = useRouter();
  const profile = useProfile();
  const [p, setP] = useState(profile);
  const [seen, setSeen] = useState(profile);
  if (seen !== profile) { setSeen(profile); setP(profile); }
  const pref = (k: 'fy_lang' | 'fy_theme', v: string) => { setPref(k, v); router.refresh(); };

  return (
    <div className="stack" style={{ gap: 20, marginTop: 12 }}>
      <form className="card card-pad stack" onSubmit={e => { e.preventDefault(); saveProfile(p); toast(d.saved); }}>
        <div><h2 style={{ fontSize: 18 }}>{d.myDetails}</h2><p className="hint">{d.myDetailsSub}</p></div>
        <div className="field"><label htmlFor="p-name">{d.name}</label><input id="p-name" autoComplete="name" value={p.name} onChange={e => setP({ ...p, name: e.target.value })} /></div>
        <div className="field"><label htmlFor="p-phone">{d.phone}</label><input id="p-phone" type="tel" dir="ltr" autoComplete="tel" value={p.phone} onChange={e => setP({ ...p, phone: e.target.value })} /></div>
        <div className="field"><label htmlFor="p-area">{d.address}</label><input id="p-area" autoComplete="street-address" value={p.area} onChange={e => setP({ ...p, area: e.target.value })} /></div>
        <button className="btn" style={{ justifySelf: 'start' }}>{d.save}</button>
      </form>

      <div className="list-group">
        <div className="list-item"><span>{d.language}</span>
          <div className="segmented" role="group" aria-label={d.language}>
            <button type="button" aria-pressed={lang === 'ar'} onClick={() => pref('fy_lang', 'ar')}>العربية</button>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => pref('fy_lang', 'en')}>English</button>
          </div>
        </div>
        <div className="list-item"><span>{d.theme}</span>
          <div className="segmented" role="group" aria-label={d.theme}>
            <button type="button" aria-pressed={theme === 'light'} onClick={() => pref('fy_theme', 'light')}>{d.light}</button>
            <button type="button" aria-pressed={theme === 'dark'} onClick={() => pref('fy_theme', 'dark')}>{d.dark}</button>
          </div>
        </div>
      </div>

      <nav className="list-group" aria-label={d.account}>
        <Link className="list-item" href="/orders"><Package aria-hidden />{d.myOrders}<ChevronRight className="chev" aria-hidden /></Link>
        <Link className="list-item" href="/about"><Info aria-hidden />{d.aboutTitle}<ChevronRight className="chev" aria-hidden /></Link>
        <Link className="list-item" href="/contact"><MessageSquare aria-hidden />{d.contactTitle}<ChevronRight className="chev" aria-hidden /></Link>
        <a className="list-item" href={`https://wa.me/${SITE.adminWhatsapp}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden />{d.whatsappUs}<ChevronRight className="chev" aria-hidden /></a>
        <Link className="list-item" href="/login"><LogIn aria-hidden />{d.staffLogin}<ChevronRight className="chev" aria-hidden /></Link>
      </nav>
    </div>
  );
}
