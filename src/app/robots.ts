import type { MetadataRoute } from 'next';
import { SITE } from '@/shared/config/site';

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/cart', '/orders', '/account', '/login'] }], sitemap: `${SITE.url}/sitemap.xml` };
}
