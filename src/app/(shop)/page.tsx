import Link from 'next/link';
import { ArrowLeft, ArrowRight, BadgeCheck, MessageCircle, PackageCheck, Store, Truck } from 'lucide-react';
import { getAllPublicProducts, getPublicStores } from '@/modules/catalog/server';
import { CategoryTile, ProductCard, StoreCard } from '@/modules/catalog/client';
import { storeStatus, type PublicProduct } from '@/modules/catalog';
import { getLook, getSiteContent } from '@/modules/site/server';
import { Hero, Marquee, StatsBand } from '@/modules/site/client';
import { Empty } from '@/shared/ui/Empty';
import { Rail } from '@/shared/ui/Rail';
import { t } from '@/shared/i18n/dict';

/** Arabic number agreement: 1 متجر, 2 متجران, 3–10 متاجر, 11+ متجرًا. */
const storesWord = (n: number) => (n === 2 ? 'متجران' : n >= 3 && n <= 10 ? 'متاجر' : n > 10 ? 'متجرًا' : 'متجر');

/** Round-robin across stores so one big store doesn't fill every row. */
function mix(list: PublicProduct[], take: number) {
  const byStore = new Map<string, PublicProduct[]>();
  list.forEach(p => byStore.set(p.storeId, [...(byStore.get(p.storeId) ?? []), p]));
  const queues = [...byStore.values()];
  const out: PublicProduct[] = [];
  for (let i = 0; out.length < take && queues.some(q => q.length > i); i++) queues.forEach(q => { if (q[i] && out.length < take) out.push(q[i]); });
  return out;
}

export default async function HomePage() {
  const [look, stores, products, content] = await Promise.all([getLook(), getPublicStores(), getAllPublicProducts(), getSiteContent()]);
  const d = t(look.lang);
  const en = look.lang === 'en';
  const theme = look.siteTheme;
  const Arrow = en ? ArrowRight : ArrowLeft;
  const storeById = new Map(stores.map(s => [s.id, s]));
  const canOrder = (id: string) => { const s = storeById.get(id); return !!s && storeStatus(s).canOrder; };

  const shown = products.filter(p => storeById.has(p.storeId) && p.available);
  const withImg = shown.filter(p => p.images[0]);
  const fresh = mix(withImg.filter(p => p.isNew).concat(withImg.filter(p => !p.isNew)), 12);
  const deals = mix(withImg.filter(p => p.price != null && p.oldPrice > p.price), 12);
  const heroStores = stores.filter(s => s.image).map(s => ({ src: s.image, name: s.name, type: s.type, href: `/stores/${s.id}` }));

  const catMap = new Map<string, { count: number; image?: string; stores: Set<string> }>();
  shown.forEach(p => {
    if (!p.category) return;
    const c = catMap.get(p.category) ?? { count: 0, stores: new Set<string>() };
    c.count++; c.stores.add(p.storeId); if (!c.image && p.images[0]) c.image = p.images[0];
    catMap.set(p.category, c);
  });
  const storeNames = (ids: Set<string>) => {
    const names = [...ids].map(id => storeById.get(id)?.name).filter(Boolean) as string[];
    return names.length > 2 ? `${names.slice(0, 2).join(' · ')} +${names.length - 2}` : names.join(' · ');
  };
  const cats = [...catMap.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 8);

  const card = (p: PublicProduct) => <ProductCard key={p.id} p={p} lang={look.lang} canOrder={canOrder(p.storeId)} storeName={storeById.get(p.storeId)?.name} />;
  const why = [BadgeCheck, Truck, MessageCircle, PackageCheck].map((Icon, i) => ({ Icon, title: content.t(`home.why${i + 1}.title`, look.lang), text: content.t(`home.why${i + 1}.text`, look.lang) })).filter(w => w.title);

  return (
    <>
        <Hero
          lang={look.lang}
          eyebrow={en ? theme.badgeEn || theme.nameEn : theme.badgeAr || theme.nameAr}
          title={look.welcomeText || d.welcome}
          highlight={en ? 'Fayhaa' : 'فيحاء'}
          sub={en ? theme.taglineEn : theme.taglineAr}
          stores={heroStores}
          chips={en ? [`${stores.length} stores in Tripoli`, 'Direct delivery', 'Order on WhatsApp'] : [`${stores.length} ${storesWord(stores.length)} في طرابلس`, 'توصيل مباشر', 'اطلب عبر واتساب']}
          cta1={{ label: en ? 'Shop products' : 'تسوّق المنتجات', href: '/explore' }}
          cta2={{ label: en ? 'Browse stores' : 'تصفّح المتاجر', href: '#stores' }}
        />

      <Marquee words={[...stores.map(s => s.name), ...cats.map(([c]) => c)]} />

      <div className="container page">
        <section className="section" id="stores">
          <div className="section-head">
            <div><span className="kicker">{en ? 'Stores' : 'المتاجر'}</span><h2 className="section-title">{en ? 'Pick a store, start your order' : 'اختر متجراً وابدأ طلبك'}</h2></div>
            <Link href="/explore" className="btn btn--ghost btn--sm">{d.exploreTitle} <Arrow aria-hidden /></Link>
          </div>
          {stores.length ? (
            <div className="stores-grid">{stores.map((s, i) => <StoreCard key={s.id} store={s} lang={look.lang} priority={i < 2} />)}</div>
          ) : <Empty icon={<Store aria-hidden />} title={d.noStores} />}
        </section>

        {cats.length > 2 && (
          <section className="section">
            <div className="section-head">
              <div><span className="kicker">{en ? 'Categories' : 'الأقسام'}</span><h2 className="section-title">{en ? 'Shop by category' : 'تسوّق حسب القسم'}</h2></div>
              <Link href="/explore" className="btn btn--ghost btn--sm">{en ? 'View all' : 'عرض الكل'} <Arrow aria-hidden /></Link>
            </div>
            <div className="cat-grid">
              {cats.map(([name, c]) => (
                <CategoryTile key={name} name={name} href={`/explore?cat=${encodeURIComponent(name)}`} image={c.image} stores={storeNames(c.stores)} lang={look.lang} />
              ))}
            </div>
          </section>
        )}

        {fresh.length > 0 && (
          <section className="section">
            <div className="section-head">
              <div><span className="kicker">{en ? 'Just in' : 'وصل حديثاً'}</span><h2 className="section-title">{en ? 'New in the stores' : 'جديد المتاجر'}</h2></div>
              <Link href="/explore" className="btn btn--ghost btn--sm">{en ? 'View all' : 'عرض الكل'} <Arrow aria-hidden /></Link>
            </div>
            <Rail label={en ? 'New products' : 'منتجات جديدة'}>{fresh.map(card)}</Rail>
          </section>
        )}

        {deals.length > 0 && (
          <section className="section">
            <div className="section-head">
              <div><span className="kicker hot">{en ? 'Offers' : 'عروض'}</span><h2 className="section-title">{en ? 'Deals worth grabbing' : 'عروض لا تفوّتها'}</h2></div>
            </div>
            <Rail label={en ? 'Deals' : 'العروض'}>{deals.map(card)}</Rail>
          </section>
        )}
      </div>

      <div className="container">
        <StatsBand items={[
          { value: stores.length, label: en ? 'Stores' : 'متجر' },
          { value: shown.length, suffix: '+', label: en ? 'Products' : 'منتج' },
          { value: catMap.size, label: en ? 'Categories' : 'قسم' },
        ]} />
      </div>

      <div className="container page">
        <section className="section">
          <div className="section-head"><div><span className="kicker">{en ? 'Why Fayhaa' : 'لماذا فيحاء'}</span><h2 className="section-title">{content.t('home.why.title', look.lang)}</h2></div></div>
          <div className="why-grid">
            {why.map(({ Icon, title, text }, i) => (
              <div key={title} className="why" style={{ '--i': i } as React.CSSProperties}>
                <span className="why-ic"><Icon aria-hidden /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
