import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { readAllProducts, readAllStores, readProduct, readStoreProducts } from './repo';
import { toPublicProduct, toPublicStore } from './mappers';
import { TAG } from './tags';

const REVALIDATE = 600; // safety net; mutations invalidate tags immediately

/** Stores visible to the public (active & not hidden). One cached read serves every visitor. */
export const getPublicStores = cache(
  unstable_cache(async () => (await readAllStores()).filter(s => s.active && !s.hidden).map(toPublicStore), ['public-stores-v2'], {
    tags: [TAG.stores],
    revalidate: REVALIDATE,
  }),
);

export const getPublicStore = cache(async (id: string) => (await getPublicStores()).find(s => s.id === id) ?? null);

/** Products of a single store — loaded only when that store is opened. */
export const getStoreProducts = cache((storeId: string) =>
  unstable_cache(async () => (await readStoreProducts(storeId)).map(toPublicProduct), ['store-products-v2', storeId], {
    tags: [TAG.products, TAG.storeProducts(storeId)],
    revalidate: REVALIDATE,
  })(),
);

/** Lightweight catalogue of every visible product (no base64), for explore + search. */
export const getAllPublicProducts = cache(
  unstable_cache(
    async () => {
      const visible = new Set((await readAllStores()).filter(s => s.active && !s.hidden).map(s => s.id));
      return (await readAllProducts()).filter(p => visible.has(p.storeId)).map(toPublicProduct);
    },
    ['all-products-v2'],
    { tags: [TAG.products, TAG.stores], revalidate: REVALIDATE },
  ),
);

export const getPublicProduct = cache((id: string) =>
  unstable_cache(
    async () => {
      const p = await readProduct(id);
      return p ? toPublicProduct(p) : null;
    },
    ['product-v2', id],
    { tags: [TAG.products, TAG.product(id)], revalidate: REVALIDATE },
  )(),
);
