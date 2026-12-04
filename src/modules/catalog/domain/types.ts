export type DeliveryZone = { area: string; fee: number };
export type StoreStatusMode = 'open' | 'soon' | 'closed' | 'hours';
export type AdminOverride = 'auto' | 'force_open' | 'force_closed';
export type ViewSize = 'large' | 'medium' | 'small' | 'list';

/** Full store document, as stored in `bs_stores` (server/admin only — contains staff emails). */
export interface StoreRecord {
  id: string;
  name: string;
  type: string;
  meta: string;
  description: string;
  image: string;
  active: boolean;
  hidden: boolean;
  statusMode: StoreStatusMode;
  openTime: string;
  closeTime: string;
  adminOverride: AdminOverride;
  subEnabled: boolean;
  subFee: number;
  subPaidDate: string;
  subPaidDateMs: number;
  subDueDate: string;
  subDueDateMs: number;
  deliveryZones: DeliveryZone[];
  defaultDeliveryFee: number;
  ownerEmail: string;
  pickerEmail: string;
  driverEmail: string;
  theme: 'light' | 'dark';
  lang: 'ar' | 'en';
  viewSize: ViewSize;
  whatsapp: string;
  order: number;
  updatedAtMs: number;
}

/** What visitors receive — no staff emails, no billing details, no base64 images. */
export interface PublicStore {
  id: string;
  name: string;
  type: string;
  meta: string;
  description: string;
  image: string;
  statusMode: StoreStatusMode;
  openTime: string;
  closeTime: string;
  adminOverride: AdminOverride;
  subEnabled: boolean;
  subExpiryMs: number;
  deliveryZones: DeliveryZone[];
  defaultDeliveryFee: number;
  theme: 'light' | 'dark';
  lang: 'ar' | 'en';
  viewSize: ViewSize;
  whatsapp: string;
}

export interface ProductRecord {
  id: string;
  storeId: string;
  barcode: string;
  category: string;
  title: string;
  author: string;
  description: string;
  price: number | null;
  oldPrice: number;
  available: boolean;
  isNew: boolean;
  images: string[];
  order: number;
  updatedAtMs: number;
}

export type PublicProduct = Omit<ProductRecord, 'order' | 'updatedAtMs' | 'barcode'>;

export interface GlobalItem {
  id: string;
  code: string;
  category: string;
  title: string;
  author: string;
  description: string;
  price: number | null;
  image: string;
  updatedAtMs: number;
}
