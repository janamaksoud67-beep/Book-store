import { z } from 'zod';

const money = z.coerce.number().min(0).max(1_000_000);
const time = z.string().regex(/^$|^\d{2}:\d{2}$/);
const date = z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/);
const email = z.union([z.literal(''), z.string().trim().toLowerCase().email().max(200)]);
const image = z.string().max(1_500_000).refine(s => s === '' || /^https:\/\//.test(s) || s.startsWith('data:image/') || s.startsWith('/api/img/'), 'invalid image');

export const storeInput = z.object({
  id: z.string().max(100).optional(),
  name: z.string().trim().min(1).max(120),
  type: z.string().trim().max(120).default(''),
  meta: z.string().trim().max(200).default(''),
  description: z.string().trim().max(2000).default(''),
  image: image.default(''),
  hidden: z.boolean().default(false),
  active: z.boolean().default(true),
  statusMode: z.enum(['open', 'soon', 'closed', 'hours']).default('open'),
  openTime: time.default(''),
  closeTime: time.default(''),
  defaultDeliveryFee: money.default(0),
  deliveryZones: z.array(z.object({ area: z.string().trim().min(1).max(80), fee: money })).max(100).default([]),
  ownerEmail: email.default(''),
  pickerEmail: email.default(''),
  driverEmail: email.default(''),
  theme: z.enum(['light', 'dark']).default('light'),
  lang: z.enum(['ar', 'en']).default('ar'),
  viewSize: z.enum(['large', 'medium', 'small', 'list']).default('large'),
  whatsapp: z.string().trim().max(30).default(''),
  // super-admin only (ignored for owners)
  subEnabled: z.boolean().default(false),
  subFee: money.default(10),
  subPaidDate: date.default(''),
  subDueDate: date.default(''),
  adminOverride: z.enum(['auto', 'force_open', 'force_closed']).default('auto'),
});
export type StoreInput = z.input<typeof storeInput>;

export const productInput = z.object({
  id: z.string().max(100).optional(),
  storeId: z.string().min(1).max(100),
  barcode: z.string().trim().max(80).default(''),
  category: z.string().trim().max(80).default('عام'),
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().max(200).default(''),
  description: z.string().trim().max(4000).default(''),
  price: money.nullable().default(null),
  oldPrice: money.default(0),
  available: z.boolean().default(true),
  isNew: z.boolean().default(false),
  images: z.array(image).max(10).default([]),
});
export type ProductInput = z.input<typeof productInput>;

export const importRow = z.object({
  category: z.string().trim().max(80).default('عام'),
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().max(200).default(''),
  description: z.string().trim().max(4000).default(''),
  price: money.nullable().default(null),
  oldPrice: money.default(0),
  available: z.boolean().default(true),
  isNew: z.boolean().default(false),
  images: z.array(z.string().url().max(2000)).max(5).default([]),
});
export type ImportRow = z.input<typeof importRow>;

export const globalInput = z.object({
  id: z.string().max(120).optional(),
  code: z.string().trim().min(1).max(80),
  category: z.string().trim().max(80).default('عام'),
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().max(200).default(''),
  description: z.string().trim().max(2000).default(''),
  price: money.nullable().default(null),
  image: image.default(''),
});
export type GlobalInput = z.input<typeof globalInput>;
