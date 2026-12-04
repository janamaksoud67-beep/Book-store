import Image from 'next/image';
import { isOptimizable } from '@/shared/lib/image-url';

/**
 * Optimised image when the source is ours (Firebase Storage or /api/img), plain lazy <img> otherwise
 * (arbitrary URLs imported from Excel — we don't proxy unknown hosts through the optimiser).
 * The parent must be position:relative with a fixed aspect ratio (prevents layout shift).
 */
export function Img({ src, alt, sizes, priority, className }: { src: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  if (!src) return null;
  if (isOptimizable(src)) {
    return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" className={className} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}
