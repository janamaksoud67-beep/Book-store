'use client';
import { useRef, useState } from 'react';
import { Img } from '@/shared/ui/Img';

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  if (!images.length) return <div className="gallery-track"><div className="gallery-slide" style={{ display: 'grid', placeItems: 'center', background: 'var(--primary-soft)', color: 'var(--primary)', fontFamily: 'var(--font-display)', fontSize: 32, padding: 24, textAlign: 'center' }}>{title}</div></div>;
  const go = (i: number) => {
    const el = track.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    setIdx(i);
  };
  return (
    <div className="gallery">
      <div
        className="gallery-track" ref={track} aria-roledescription="carousel"
        onScroll={e => { const el = e.currentTarget; setIdx(Math.round(Math.abs(el.scrollLeft) / el.clientWidth)); }}
      >
        {images.map((src, i) => (
          <div className="gallery-slide" key={src + i} aria-label={`${i + 1} / ${images.length}`}>
            <Img src={src} alt={i === 0 ? title : `${title} (${i + 1})`} sizes="(min-width:900px) 560px, 100vw" priority={i === 0} />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <div className="gallery-dots hide-desktop" aria-hidden>{images.map((_, i) => <span key={i} className={i === idx ? 'on' : ''} />)}</div>
          <div className="gallery-thumbs hide-mobile">
            {images.map((src, i) => (
              <button key={src + i} type="button" aria-current={i === idx} aria-label={`صورة ${i + 1}`} onClick={() => go(i)}>
                <Img src={src} alt="" sizes="64px" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
