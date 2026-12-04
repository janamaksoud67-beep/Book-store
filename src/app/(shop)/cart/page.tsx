import type { Metadata } from 'next';
import { getPublicStores } from '@/modules/catalog/server';
import { CartView } from '@/modules/ordering/client';
import { getLook } from '@/modules/site/server';
import { t } from '@/shared/i18n/dict';

export const metadata: Metadata = { title: 'السلة', robots: { index: false } };

export default async function CartPage() {
  const [look, stores] = await Promise.all([getLook(), getPublicStores()]);
  return (
    <div className="container page">
      <h1 className="page-title" style={{ marginTop: 12 }}>{t(look.lang).cartTitle}</h1>
      <CartView stores={stores} lang={look.lang} />
    </div>
  );
}
