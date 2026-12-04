import Link from 'next/link';
import { Img } from '@/shared/ui/Img';
import { t, type Lang } from '@/shared/i18n/dict';
import { usd } from '@/shared/lib/text';
import type { PublicProduct } from '../domain/types';
import { AddButton } from './AddButton';

export function ProductCard({ p, lang, canOrder, storeName, priority }: { p: PublicProduct; lang: Lang; canOrder: boolean; storeName?: string; priority?: boolean }) {
  const d = t(lang);
  const canBuy = p.available && canOrder;
  const sale = p.price != null && p.oldPrice > p.price;
  const off = sale ? Math.round((1 - p.price! / p.oldPrice) * 100) : 0;
  return (
    <article className={`product-card ${p.available ? '' : 'is-out'} ${p.images[1] ? 'has-alt' : ''}`}>
      <div className="media">
        {p.images[0] ? <Img src={p.images[0]} alt={p.title} sizes="(min-width:1100px) 280px, (min-width:700px) 33vw, 50vw" priority={priority} /> : <div className="fallback">{p.title}</div>}
        {p.images[1] && <span className="alt-img"><Img src={p.images[1]} alt="" sizes="(min-width:1100px) 280px, (min-width:700px) 33vw, 50vw" /></span>}
        <div className="badges">
          {sale && <span className="pill pill--sale badge num">-{off}%</span>}
          {p.isNew && <span className="pill pill--primary badge">{d.isNew}</span>}
          {!p.available && <span className="pill pill--muted badge">{d.out}</span>}
        </div>
      </div>
      <div className="info">
        {p.category && <span className="cat">{p.category}</span>}
        <h3><Link href={`/products/${p.id}`} className="stretched">{p.title}</Link></h3>
        {(storeName || p.author) && <p className="sub">{storeName || p.author}</p>}
        <div className="foot">
          <div className="prices">
            {p.price == null ? <span className="price-ask">{d.ask}</span> : (
              <><span className="price num">{usd(p.price)}</span>{sale && <span className="price-old num">{usd(p.oldPrice)}</span>}</>
            )}
          </div>
          <AddButton item={{ id: p.id, storeId: p.storeId, title: p.title, price: p.price, image: p.images[0] ?? '' }} disabled={!canBuy} lang={lang} />
        </div>
      </div>
    </article>
  );
}
