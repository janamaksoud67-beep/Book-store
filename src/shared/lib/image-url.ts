export type ImageKind = 'p' | 's' | 'g';

/**
 * Old documents store images as base64 data URLs inside Firestore, which made every listing
 * download megabytes. Public DTOs never carry data URLs: they are replaced with a cacheable
 * route (/api/img/...) that streams the bytes once and is then served from the CDN.
 */
export function publicImageSrc(kind: ImageKind, id: string, index: number, src: string, version: number | string) {
  if (/^https?:\/\//i.test(src)) return src;
  if (src.startsWith('data:image/')) return `/api/img/${kind}/${encodeURIComponent(id)}/${index}/${version || 0}`;
  return '';
}

export const isOptimizable = (src: string) =>
  src.startsWith('/api/img/') || /^https:\/\/(firebasestorage|storage)\.googleapis\.com\//.test(src);
