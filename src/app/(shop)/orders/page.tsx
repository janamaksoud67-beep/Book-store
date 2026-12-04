import type { Metadata } from 'next';
import { MyOrdersView } from '@/modules/ordering/client';
import { getLook } from '@/modules/site/server';
import { t } from '@/shared/i18n/dict';

export const metadata: Metadata = { title: 'طلباتي', robots: { index: false } };

export default async function OrdersPage() {
  const { lang } = await getLook();
  return (
    <div className="container page" style={{ maxWidth: 760 }}>
      <h1 className="page-title" style={{ marginTop: 12 }}>{t(lang).myOrders}</h1>
      <MyOrdersView lang={lang} />
    </div>
  );
}
