import { AppHeader, BottomNav, Footer, LegacyMigration } from '@/modules/site/client';
import { getLook, getSiteContent } from '@/modules/site/server';
import { getAllPublicProducts } from '@/modules/catalog/server';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [{ lang, theme }, c, products] = await Promise.all([getLook(), getSiteContent(), getAllPublicProducts()]);
  const counts = new Map<string, number>();
  for (const p of products) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const cats = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([name, count]) => ({ name, count }));
  return (
    <div className="shop">
      <AppHeader lang={lang} theme={theme} cats={cats} />
      <main>{children}</main>
      <Footer lang={lang} about={c.t('footer.about', lang)} whatsapp={c.t('contact.whatsapp', lang).replace(/\D/g, '')} instagram={c.t('social.instagram', lang)} facebook={c.t('social.facebook', lang)} />
      <BottomNav lang={lang} />
      <LegacyMigration />
    </div>
  );
}
