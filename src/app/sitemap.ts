import type { MetadataRoute } from 'next';
import { getAllPublicProducts, getPublicStores } from '@/modules/catalog/server';
import { SITE } from '@/shared/config/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = ['', '/explore', '/about', '/contact'].map(p => ({ url: `${SITE.url}${p}`, changeFrequency: 'daily' as const }));
  try {
    const [stores, products] = await Promise.all([getPublicStores(), getAllPublicProducts()]);
    return [...base, ...stores.map(s => ({ url: `${SITE.url}/stores/${s.id}` })), ...products.map(p => ({ url: `${SITE.url}/products/${p.id}` }))];
  } catch {
    return base;
  }
}
