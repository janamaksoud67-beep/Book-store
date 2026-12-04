'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import { Search, PackageSearch } from 'lucide-react';
import { norm } from '@/shared/lib/text';
import { t, type Lang } from '@/shared/i18n/dict';
import { Empty } from '@/shared/ui/Empty';
import type { PublicProduct, ViewSize } from '../domain/types';
import { ProductCard } from './ProductCard';

const PAGE = 48;

/** In-store browsing: category chips + instant search + incremental rendering (Quik Mart has 350+ items). */
export function StoreCatalog({ products, lang, canOrder, view }: { products: PublicProduct[]; lang: Lang; canOrder: boolean; view: ViewSize }) {
  const d = t(lang);
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const dq = useDeferredValue(q);
  const cats = useMemo(() => ['all', ...new Set(products.map(p => p.category))], [products]);
  const list = useMemo(() => {
    const nq = norm(dq);
    return products.filter(p => (cat === 'all' || p.category === cat) && (!nq || norm(`${p.title} ${p.author} ${p.category} ${p.description}`).includes(nq)));
  }, [products, cat, dq]);

  return (
    <>
      <div className="toolbar">
        {products.length > 8 && (
          <div className="search-box field">
            <Search aria-hidden />
            <input type="search" placeholder={d.searchPh} value={q} onChange={e => { setQ(e.target.value); setLimit(PAGE); }} aria-label={d.search} />
          </div>
        )}
        {cats.length > 2 && (
          <div className="chips" role="group" aria-label="categories">
            {cats.map(c => (
              <button key={c} type="button" className="chip" aria-pressed={c === cat} onClick={() => { setCat(c); setLimit(PAGE); }}>
                {c === 'all' ? d.allCats : c}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="muted" style={{ fontSize: 13.5, margin: '4px 0 10px' }}>{list.length} {d.items}</p>
      {list.length ? (
        <div className={`products v-${view}`}>
          {list.slice(0, limit).map((p, i) => <ProductCard key={p.id} p={p} lang={lang} canOrder={canOrder} priority={i < 4} />)}
        </div>
      ) : (
        <Empty icon={<PackageSearch aria-hidden />} title={d.noItems} />
      )}
      {list.length > limit && (
        <div className="pager"><button type="button" className="btn btn--ghost" onClick={() => setLimit(l => l + PAGE)}>{d.loadMore}</button></div>
      )}
    </>
  );
}
