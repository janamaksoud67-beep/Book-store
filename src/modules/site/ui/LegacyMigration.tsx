'use client';
import { useEffect } from 'react';

/**
 * One-time import of data the old site kept in localStorage (customer details, cart, order history),
 * so returning customers don't lose anything after the switch.
 */
export function LegacyMigration() {
  useEffect(() => {
    try {
      if (localStorage.getItem('fayhaa_migrated_v2')) return;
      const get = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
      const prof = get('fayhaa_customer_user_v1') || get('fayhaa_cust_v1');
      if (prof && !localStorage.getItem('fayhaa_profile_v2')) localStorage.setItem('fayhaa_profile_v2', JSON.stringify({ name: prof.name || '', phone: prof.phone || '', area: prof.area || '' }));
      const my = get('fayhaa_my_orders_v1');
      if (Array.isArray(my) && !localStorage.getItem('fayhaa_my_orders_v2')) {
        localStorage.setItem('fayhaa_my_orders_v2', JSON.stringify(my.slice(0, 30).map((o: Record<string, unknown>) => ({
          id: o.id, storeName: o.storeName || '', total: Number(o.total) || 0, createdAtMs: Number(o.ts) || 0, status: o.st || 'جديد',
          items: Array.isArray(o.items) ? (o.items as { title: string; qty: number }[]).map(i => ({ title: i.title, qty: i.qty })) : [],
        }))));
      }
      localStorage.setItem('fayhaa_migrated_v2', '1');
    } catch { /* storage unavailable */ }
  }, []);
  return null;
}
