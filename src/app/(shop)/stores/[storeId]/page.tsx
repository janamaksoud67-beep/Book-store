import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Clock, Truck, MessageCircle } from 'lucide-react';
import { getPublicStore, getStoreProducts } from '@/modules/catalog/server';
import { StoreCatalog, StatusPill } from '@/modules/catalog/client';
import { minDeliveryFee, storeStatus } from '@/modules/catalog';
import { getLook } from '@/modules/site/server';
import { Img } from '@/shared/ui/Img';
import { t, dirOf } from '@/shared/i18n/dict';
import { usd, waNumber } from '@/shared/lib/text';

type Props = { params: Promise<{ storeId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getPublicStore((await params).storeId);
  if (!s) return {};
  return { title: s.name, description: s.description || s.type, openGraph: { images: s.image ? [s.image] : [] }, alternates: { canonical: `/stores/${s.id}` } };
}

export default async function StorePage({ params }: Props) {
  const { storeId } = await params;
  const store = await getPublicStore(storeId);
  if (!store) notFound();
  const [look, products] = await Promise.all([getLook({ lang: store.lang, theme: store.theme }), getStoreProducts(store.id)]);
  const d = t(look.lang);
  const st = storeStatus(store);
  const fee = minDeliveryFee(store);
  const hours = st.open && st.close ? (st.kind === 'open' ? d.hoursRange(st.open, st.close) : d.closedHoursRange(st.open, st.close)) : '';

  return (
    <div className="container page" data-theme={look.theme} dir={dirOf(look.lang)} lang={look.lang}>
      <section className="store-hero" data-parallax>
        <div className="cover">{store.image ? <Img src={store.image} alt={store.name} sizes="(min-width:1200px) 1150px, 100vw" priority /> : null}</div>
        <div className="body">
          <div className="row"><h1>{store.name}</h1><StatusPill kind={st.kind} lang={look.lang} /></div>
          {(store.description || store.type) && <p className="muted">{store.description || store.type}</p>}
          <div className="store-meta">
            {hours && <span><Clock aria-hidden /> {hours}</span>}
            {fee > 0 && <span><Truck aria-hidden /> {d.deliveryFrom} <span className="num">{usd(fee)}</span>{store.deliveryZones.length ? ` · ${d.deliveryByArea}` : ''}</span>}
            {store.meta && <span>{store.meta}</span>}
          </div>
          {!st.canOrder && <p className="pill pill--bad" style={{ justifySelf: 'start' }}>{d.storeNotOpen}</p>}
          {store.whatsapp && (
            <a className="btn btn--ghost btn--sm" style={{ justifySelf: 'start' }} href={`https://wa.me/${waNumber(store.whatsapp)}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden /> {look.lang === 'en' ? 'WhatsApp' : 'واتساب'}</a>
          )}
        </div>
      </section>
      <StoreCatalog products={products} lang={look.lang} canOrder={st.canOrder} view={store.viewSize} />
    </div>
  );
}
