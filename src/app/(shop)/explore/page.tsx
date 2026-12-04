import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, PackageSearch } from 'lucide-react';
import { getAllPublicProducts, getPublicStores } from '@/modules/catalog/server';
import { ProductCard } from '@/modules/catalog/client';
import { storeStatus } from '@/modules/catalog';
import { getLook } from '@/modules/site/server';
import { Empty } from '@/shared/ui/Empty';
import { norm } from '@/shared/lib/text';
import { t } from '@/shared/i18n/dict';

export const metadata: Metadata = { title: 'استكشاف المنتجات' };
const PER_PAGE = 24;

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; store?: string; page?: string; focus?: string }> }) {
  const sp = await searchParams;
  const [look, stores, products] = await Promise.all([getLook(), getPublicStores(), getAllPublicProducts()]);
  const d = t(look.lang);
  const storeById = new Map(stores.map(s => [s.id, s]));
  const canOrder = new Map(stores.map(s => [s.id, storeStatus(s).canOrder]));
  const q = norm(sp.q ?? '');
  const scoped = products.filter(p => storeById.has(p.storeId) && (!sp.store || p.storeId === sp.store));
  const cats = [...new Set(scoped.map(p => p.category))].slice(0, 30);
  const filtered = scoped.filter(p =>
    (!sp.cat || p.category === sp.cat) &&
    (!q || norm(`${p.title} ${p.author} ${p.category} ${p.description} ${storeById.get(p.storeId)?.name ?? ''}`).includes(q)));
  const page = Math.max(1, Number(sp.page) || 1);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const list = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const href = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { q: sp.q, cat: sp.cat, store: sp.store, ...over };
    Object.entries(merged).forEach(([k, v]) => v && u.set(k, v));
    const s = u.toString();
    return s ? `/explore?${s}` : '/explore';
  };

  return (
    <div className="container page">
      <div className="section-head" style={{ marginTop: 12 }}>
        <div><h1 className="page-title">{d.exploreTitle}</h1><p className="muted">{d.exploreSub}</p></div>
      </div>
      <div className="toolbar">
        <form action="/explore" className="search-box field">
          <Search aria-hidden />
          <input type="search" name="q" defaultValue={sp.q ?? ''} placeholder={d.searchPh} aria-label={d.search} enterKeyHint="search" autoFocus={!!sp.focus} />
          {sp.store && <input type="hidden" name="store" value={sp.store} />}
        </form>
        <div className="chips" aria-label={d.allStores}>
          <Link className="chip" href={href({ store: undefined, cat: undefined, page: undefined })} aria-current={!sp.store ? 'page' : undefined}>{d.allStores}</Link>
          {stores.map(s => <Link key={s.id} className="chip" href={href({ store: s.id, cat: undefined, page: undefined })} aria-current={sp.store === s.id ? 'page' : undefined}>{s.name}</Link>)}
        </div>
        {cats.length > 1 && (
          <div className="chips" aria-label="categories">
            <Link className="chip" href={href({ cat: undefined, page: undefined })} aria-current={!sp.cat ? 'page' : undefined}>{d.allCats}</Link>
            {cats.map(c => <Link key={c} className="chip" href={href({ cat: c, page: undefined })} aria-current={sp.cat === c ? 'page' : undefined}>{c}</Link>)}
          </div>
        )}
      </div>
      <p className="muted" style={{ fontSize: 13.5, margin: '4px 0 10px' }}>
        {sp.q ? `${d.resultsFor} «${sp.q}» — ` : ''}{filtered.length} {d.items}
      </p>
      {list.length ? (
        <div className="products v-medium">
          {list.map((p, i) => <ProductCard key={p.id} p={p} lang={look.lang} canOrder={canOrder.get(p.storeId) ?? false} storeName={storeById.get(p.storeId)?.name} priority={i < 4} />)}
        </div>
      ) : <Empty icon={<PackageSearch aria-hidden />} title={d.noItems} />}
      {pages > 1 && (
        <nav className="pager" aria-label="pagination">
          {page > 1 && <Link className="btn btn--ghost" href={href({ page: String(page - 1) })}>‹</Link>}
          <span className="btn btn--soft num" aria-current="page">{page} / {pages}</span>
          {page < pages && <Link className="btn btn--ghost" href={href({ page: String(page + 1) })}>›</Link>}
        </nav>
      )}
    </div>
  );
}
