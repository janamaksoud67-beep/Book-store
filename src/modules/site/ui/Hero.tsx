import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { StoreGallery, type GalleryStore } from './StoreGallery';

export type HeroStore = GalleryStore;

/**
 * Home hero: a calm, centred headline over a faint mashrabiya lattice, then every store's cover
 * in one slow, draggable gallery strip.
 */
export function Hero({ lang, eyebrow, title, highlight, sub, stores, chips, cta1, cta2 }: {
  lang: 'ar' | 'en'; eyebrow: string; title: string; highlight: string; sub: string; stores: HeroStore[];
  chips: [string, string, string]; cta1: { label: string; href: string }; cta2: { label: string; href: string };
}) {
  const Arrow = lang === 'en' ? ArrowRight : ArrowLeft;
  const words = title.split(/\s+/).filter(Boolean);
  return (
    <section className="hero3">
      <div className="h3-copy">
        <span className="h3-eyebrow">{eyebrow}</span>
        <h1 className="h3-title">
          {words.map((w, i) => <span key={i} className={`w${w.includes(highlight) ? ' hl' : ''}`} style={{ '--i': i } as React.CSSProperties}>{w}</span>)}
        </h1>
        {sub && <p className="h3-sub">{sub}</p>}
        <div className="h3-ctas">
          <Link href={cta1.href} className="btn btn--lg">{cta1.label}<Arrow aria-hidden /></Link>
          <Link href={cta2.href} className="btn btn--lg btn--ghost">{cta2.label}</Link>
        </div>
        <ul className="h3-facts">{chips.map(c => <li key={c}>{c}</li>)}</ul>
      </div>
      <StoreGallery stores={stores} />
    </section>
  );
}
