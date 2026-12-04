import Link from 'next/link';
import { Clock, Truck } from 'lucide-react';
import { Img } from '@/shared/ui/Img';
import { t, type Lang } from '@/shared/i18n/dict';
import { usd } from '@/shared/lib/text';
import { storeStatus } from '../domain/store-status';
import { minDeliveryFee } from '../domain/delivery';
import type { PublicStore } from '../domain/types';
import { StatusPill } from './StatusPill';

export function StoreCard({ store, lang, priority }: { store: PublicStore; lang: Lang; priority?: boolean }) {
  const d = t(lang);
  const st = storeStatus(store);
  const fee = minDeliveryFee(store);
  return (
    <Link href={`/stores/${store.id}`} className="store-card" prefetch>
      <div className="store-cover">
        {store.image ? <Img src={store.image} alt={store.name} sizes="(min-width:1100px) 380px, (min-width:640px) 50vw, 100vw" priority={priority} /> : <div className="fallback">{store.name}</div>}
        <StatusPill kind={st.kind} lang={lang} />
        <span className="cover-shade" aria-hidden />
      </div>
      <div className="store-card-body">
        <h2>{store.name}</h2>
        {store.type && <p className="muted" style={{ fontSize: 14 }}>{store.type}</p>}
        <div className="store-meta">
          {st.open && st.close && <span><Clock aria-hidden /> <span className="num">{st.open} – {st.close}</span></span>}
          {fee > 0 && <span><Truck aria-hidden /> {d.deliveryFrom} <span className="num">{usd(fee)}</span></span>}
          {store.meta && <span>{store.meta}</span>}
        </div>
      </div>
    </Link>
  );
}
