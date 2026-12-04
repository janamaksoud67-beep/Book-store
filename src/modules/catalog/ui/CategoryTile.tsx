import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Img } from '@/shared/ui/Img';

/** Category tile: product image on a soft panel, category name and the stores that sell it. */
export function CategoryTile({ name, href, image, stores, lang }: { name: string; href: string; image?: string; stores: string; lang: 'ar' | 'en' }) {
  const Arrow = lang === 'en' ? ArrowRight : ArrowLeft;
  return (
    <Link href={href} className="cat-tile">
      <span className="ct-media">{image ? <Img src={image} alt="" sizes="(min-width:1100px) 260px, 45vw" /> : <span className="ct-letter">{name.slice(0, 1)}</span>}</span>
      <span className="ct-foot">
        <span className="ct-text"><strong>{name}</strong><small>{stores}</small></span>
        <span className="ct-go" aria-hidden><Arrow /></span>
      </span>
    </Link>
  );
}
