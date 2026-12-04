import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getPublicProduct, getPublicStore, getStoreProducts } from '@/modules/catalog/server';
import { BuyPanel, Gallery, ProductCard, StatusPill } from '@/modules/catalog/client';
import { storeStatus } from '@/modules/catalog';
import { getLook } from '@/modules/site/server';
import { Img } from '@/shared/ui/Img';
import { SITE } from '@/shared/config/site';
import { t, dirOf } from '@/shared/i18n/dict';
import { usd } from '@/shared/lib/text';

type Props = { params: Promise<{ productId: string }> };

async function load(id: string) {
  const p = await getPublicProduct(id);
  if (!p) return null;
  const store = await getPublicStore(p.storeId);
  return store ? { p, store } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load((await params).productId);
  if (!r) return {};
  const desc = r.p.description || `${r.p.title} — ${r.store.name}`;
  return { title: r.p.title, description: desc.slice(0, 160), openGraph: { images: r.p.images.slice(0, 1) }, alternates: { canonical: `/products/${r.p.id}` } };
}

export default async function ProductPage({ params }: Props) {
  const r = await load((await params).productId);
  if (!r) notFound();
  const { p, store } = r;
  const [look, siblings] = await Promise.all([getLook({ lang: store.lang, theme: store.theme }), getStoreProducts(store.id)]);
  const d = t(look.lang);
  const st = storeStatus(store);
  const more = siblings.filter(x => x.id !== p.id && x.category === p.category).concat(siblings.filter(x => x.id !== p.id && x.category !== p.category)).slice(0, 8);
  const abs = (u: string) => (u.startsWith('http') ? u : `${SITE.url}${u}`);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: p.description || undefined,
    image: p.images.map(abs), category: p.category, brand: p.author ? { '@type': 'Brand', name: p.author } : undefined,
    offers: p.price == null ? undefined : {
      '@type': 'Offer', price: p.price.toFixed(2), priceCurrency: 'USD', url: `${SITE.url}/products/${p.id}`,
      availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: store.name },
    },
  };

  return (
    <div className="container page pdp-page" data-theme={look.theme} dir={dirOf(look.lang)} lang={look.lang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="breadcrumb" className="row hint hide-mobile" style={{ marginTop: 16 }}>
        <Link href="/">{d.navStores}</Link><ChevronRight className="flip-rtl" width={14} aria-hidden />
        <Link href={`/stores/${store.id}`}>{store.name}</Link><ChevronRight className="flip-rtl" width={14} aria-hidden />
        <span>{p.category}</span>
      </nav>
      <div className="pdp">
        <Gallery images={p.images} title={p.title} />
        <div className="pdp-info">
          <div className="row">
            <span className="pill pill--muted">{p.category}</span>
            {p.isNew && <span className="pill pill--primary">{d.isNew}</span>}
            <span className={`pill ${p.available ? 'pill--ok' : 'pill--bad'}`}>{p.available ? d.avail : d.out}</span>
          </div>
          <h1>{p.title}</h1>
          {p.author && <p className="muted">{p.author}</p>}
          <div>
            {p.price == null ? <span className="price-ask" style={{ fontSize: 16 }}>{d.ask}</span> : (
              <><span className="pdp-price num">{usd(p.price)}</span>{p.oldPrice > p.price && <span className="price-old num" style={{ fontSize: 17 }}>{usd(p.oldPrice)}</span>}</>
            )}
          </div>
          <BuyPanel p={p} lang={look.lang} canOrder={st.canOrder} />
          <Link href={`/stores/${store.id}`} className="store-link">
            <span className="thumb">{store.image ? <Img src={store.image} alt="" sizes="48px" /> : store.name.slice(0, 2)}</span>
            <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: 'block' }}>{store.name}</strong><span className="hint">{d.viewStore}</span></span>
            <StatusPill kind={st.kind} lang={look.lang} />
          </Link>
          {p.description && (
            <section className="stack" style={{ gap: 6 }}>
              <h2 style={{ fontSize: 17 }}>{d.description}</h2>
              <p className="selectable" style={{ whiteSpace: 'pre-line', lineHeight: 1.85 }}>{p.description}</p>
            </section>
          )}
        </div>
      </div>
      {more.length > 0 && (
        <section className="section">
          <div className="section-head"><h2 className="section-title">{d.moreFromStore}</h2><Link className="btn btn--ghost btn--sm" href={`/stores/${store.id}`}>{d.viewStore}</Link></div>
          <div className="products v-medium">{more.map(x => <ProductCard key={x.id} p={x} lang={look.lang} canOrder={st.canOrder} />)}</div>
        </section>
      )}
    </div>
  );
}
