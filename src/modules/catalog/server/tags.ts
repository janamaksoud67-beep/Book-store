/** Cache tags — mutations call updateTag() on these so visitors see changes immediately. */
export const TAG = {
  stores: 'stores',
  products: 'products',
  storeProducts: (storeId: string) => `products:${storeId}`,
  product: (id: string) => `product:${id}`,
} as const;
