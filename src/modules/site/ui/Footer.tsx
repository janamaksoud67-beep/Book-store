import Link from 'next/link';
import { Logo } from '@/shared/ui/Logo';
import { t, type Lang } from '@/shared/i18n/dict';

export function Footer({ lang, about, whatsapp, instagram, facebook }: { lang: Lang; about: string; whatsapp: string; instagram?: string; facebook?: string }) {
  const d = t(lang);
  return (
    <footer className="site-footer">
      <div className="container cols">
        <div className="stack" style={{ gap: 8 }}>
          <Logo />
          <p>{about}</p>
          <p>© {new Date().getFullYear()} {d.brand} — {d.rights}</p>
        </div>
        <div>
          <h4>{d.brand}</h4>
          <Link href="/">{d.navStores}</Link><Link href="/explore">{d.navExplore}</Link><Link href="/about">{d.navAbout}</Link><Link href="/contact">{d.navContact}</Link>
        </div>
        <div>
          <h4>{d.account}</h4>
          <Link href="/orders">{d.myOrders}</Link><Link href="/account">{d.myDetails}</Link>
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
          {facebook && <a href={facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
          <Link href="/login">{d.staffLogin}</Link>
        </div>
      </div>
    </footer>
  );
}
