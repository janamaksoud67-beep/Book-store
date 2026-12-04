/** Firestore collection names — unchanged from the original site so both can run on the same data. */
export const COL = {
  stores: 'bs_stores',
  products: 'bs_books',
  orders: 'bs_orders',
  audit: 'bs_audit_logs',
  global: 'bs_global_catalog',
  inbox: 'bs_contact_messages',
  config: 'bs_site_config',
} as const;
