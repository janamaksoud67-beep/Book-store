'use client';
import { createLocalStore } from './local-store';
import type { OrderStatus } from '../domain/types';

export interface MyOrder { id: string; storeName: string; total: number; createdAtMs: number; status: OrderStatus; items: { title: string; qty: number }[]; gone?: boolean }
const store = createLocalStore<MyOrder[]>('fayhaa_my_orders_v2', []);
export const useMyOrders = store.use;
export const rememberOrder = (o: MyOrder) => store.update(list => [o, ...list.filter(x => x.id !== o.id)].slice(0, 30));
export const mergeTracked = (updates: Partial<MyOrder>[], requestedIds: string[]) =>
  store.update(list => list.map(o => {
    const u = updates.find(x => x.id === o.id);
    if (u) return { ...o, ...u, gone: false };
    return requestedIds.includes(o.id) ? { ...o, gone: true } : o;
  }));
