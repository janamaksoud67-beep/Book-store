import type { Metadata } from 'next';
import { requireStaffPage, kindOf, orderStoreIds, type StaffKind } from '@/modules/identity/server';
import { listBoardOrders } from '@/modules/ordering/server';
import { storeNamesFor } from '@/modules/catalog/server';
import { OrdersBoard } from '@/modules/ordering/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'الطلبات' };

export default async function OrdersPage() {
  const u = await requireStaffPage();
  const [orders, storeNames] = await Promise.all([listBoardOrders(u), storeNamesFor(u)]);
  const roleByStore: Record<string, StaffKind> = {};
  for (const id of u.driverStoreIds) roleByStore[id] = 'driver';
  for (const id of u.pickerStoreIds) roleByStore[id] = 'picker';
  for (const id of u.ownedStoreIds) roleByStore[id] = 'owner';
  return (
    <>
      <AdminTop title="الطلبات" />
      <div className="admin-content">
        <OrdersBoard initial={orders} kind={kindOf(u)} roleByStore={roleByStore} storeNames={storeNames} scope={{ all: u.isSuperAdmin, storeIds: orderStoreIds(u) }} />
      </div>
    </>
  );
}
