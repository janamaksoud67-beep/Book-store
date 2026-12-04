import { z } from 'zod';

export const placeOrderInput = z.object({
  storeId: z.string().min(1).max(100),
  channel: z.enum(['app', 'wa']),
  items: z.array(z.object({ id: z.string().min(1).max(100), qty: z.coerce.number().int().min(1).max(99) })).min(1).max(100),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[+0-9\s()-]{6,20}$/),
  area: z.string().trim().max(160).default(''),
  note: z.string().trim().max(500).default(''),
  location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).nullable().default(null),
  website: z.string().max(0).optional(), // honeypot: bots fill hidden fields
});
export type PlaceOrderInput = z.input<typeof placeOrderInput>;
