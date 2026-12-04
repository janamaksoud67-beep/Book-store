import type { Metadata } from 'next';
import { requireStaffPage } from '@/modules/identity/server';
import { listOrderHistory } from '@/modules/ordering/server';
import { storeNamesFor } from '@/modules/catalog/server';
import { OrderHistory } from '@/modules/ordering/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'سجل الطلبات' };

export default async function HistoryPage() {
  const u = await requireStaffPage();
  const [{ orders, next }, storeNames] = await Promise.all([listOrderHistory(u, {}), storeNamesFor(u)]);
  return (
    <>
      <AdminTop title="سجل الطلبات" />
      <div className="admin-content"><OrderHistory initial={orders} next={next} storeNames={storeNames} /></div>
    </>
  );
}
