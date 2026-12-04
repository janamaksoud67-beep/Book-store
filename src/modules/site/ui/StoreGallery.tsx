'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Img } from '@/shared/ui/Img';

export interface GalleryStore { src: string; name: string; type: string; href: string }

/**
 * Every store's cover in one quiet strip: drifts slowly, pauses on hover/focus,
 * drag with the mouse (touch scrolls natively), loops seamlessly (items are rendered twice).
 */
export function StoreGallery({ stores }: { stores: GalleryStore[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, paused = false, dragging = false, startX = 0, startLeft = 0, moved = 0, pos = el.scrollLeft;

    const half = () => el.scrollWidth / 2;
    const wrap = () => { const h = half(); if (pos >= h) pos -= h; else if (pos < 0) pos += h; el.scrollLeft = pos; };
    const tick = () => {
      if (!paused && !dragging && !document.hidden) { pos += 0.35; wrap(); }
      raf = requestAnimationFrame(tick);
    };
    if (!reduce) raf = requestAnimationFrame(tick);

    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true; moved = 0; startX = e.clientX; startLeft = el.scrollLeft; el.classList.add('is-grabbing');
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx));
      pos = startLeft - dx; wrap();
    };
    const up = () => {
      if (!dragging) return;
      dragging = false; el.classList.remove('is-grabbing');
      if (moved > 6) { const block = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); }; el.addEventListener('click', block, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', block, { capture: true }), 60); }
    };
    const sync = () => { if (!dragging) pos = el.scrollLeft; };          // native touch / wheel scrolling
    const pause = () => { paused = true; }, resume = () => { paused = false; pos = el.scrollLeft; };

    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    el.addEventListener('scroll', sync, { passive: true });
    el.addEventListener('mouseenter', pause); el.addEventListener('mouseleave', resume);
    el.addEventListener('focusin', pause); el.addEventListener('focusout', resume);
    el.addEventListener('touchstart', pause, { passive: true }); el.addEventListener('touchend', () => setTimeout(resume, 2500));
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      el.removeEventListener('scroll', sync); el.removeEventListener('mouseenter', pause); el.removeEventListener('mouseleave', resume);
      el.removeEventListener('focusin', pause); el.removeEventListener('focusout', resume); el.removeEventListener('touchstart', pause);
    };
  }, []);

  if (!stores.length) return null;
  const loop = stores.length > 2 ? [...stores, ...stores] : stores;
  return (
    <div className="sg" ref={ref} dir="ltr">
      <ul className="sg-track">
        {loop.map((s, i) => (
          <li key={i} className="sg-item" aria-hidden={i >= stores.length || undefined}>
            <Link href={s.href} className="sg-card" draggable={false} tabIndex={i >= stores.length ? -1 : undefined}>
              <span className="sg-photo"><Img src={s.src} alt="" sizes="(min-width: 900px) 380px, 72vw" priority={i < 3} /></span>
              <span className="sg-cap" dir="auto"><strong>{s.name}</strong>{s.type && <small>{s.type}</small>}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
