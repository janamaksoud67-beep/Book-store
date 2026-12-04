/** Status values are stored in Arabic — unchanged from the original site for data compatibility. */
export const STATUS = {
  new: 'جديد',
  prep: 'قيد التجهيز',
  ready: 'جاهزة',
  road: 'في الطريق',
  done: 'مكتمل',
  cancel: 'ملغى',
} as const;
export type OrderStatus = (typeof STATUS)[keyof typeof STATUS];
export const ALL_STATUSES: OrderStatus[] = Object.values(STATUS);
export const ACTIVE_STATUSES: OrderStatus[] = [STATUS.new, STATUS.prep, STATUS.ready, STATUS.road];

export interface OrderItem { itemId: string; title: string; category: string; qty: number; price: number | null; image?: string }

export interface Order {
  id: string;
  storeId: string;
  storeName: string;
  source: 'app' | 'whatsapp';
  customerName: string;
  customerPhone: string;
  customerArea: string;
  note: string;
  location?: { lat: number; lng: number } | null;
  mapsUrl?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  pendingCount: number;
  status: OrderStatus;
  createdAtMs: number;
  statusAtMs?: number;
  deliveredAtMs?: number;
}

/** What a customer can see when tracking (no other customers' data). */
export interface TrackedOrder { id: string; storeName: string; status: OrderStatus; total: number; createdAtMs: number; items: { title: string; qty: number }[] }
