'use client';
import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Horizontal snap carousel: swipe on touch, drag with the mouse, arrow buttons on desktop. */
export function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const page = (dir: 1 | -1) => {
    const el = ref.current; if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.85, behavior: 'smooth' });
  };
  return (
    <div className="rail">
      <button type="button" className="rail-btn prev" aria-label="السابق" onClick={() => page(-1)}><ChevronRight /></button>
      <div
        ref={ref} className="rail-track" role="region" aria-label={label} tabIndex={0}
        onPointerDown={e => { if (e.pointerType !== 'mouse') return; drag.current = { x: e.clientX, left: ref.current!.scrollLeft, moved: false }; }}
        onPointerMove={e => {
          const d = drag.current; if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 4) { d.moved = true; ref.current!.classList.add('dragging'); }
          ref.current!.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => { ref.current?.classList.remove('dragging'); setTimeout(() => { drag.current = null; }, 0); }}
        onPointerLeave={() => { ref.current?.classList.remove('dragging'); drag.current = null; }}
        onClickCapture={e => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
      >
        {children}
      </div>
      <button type="button" className="rail-btn next" aria-label="التالي" onClick={() => page(1)}><ChevronLeft /></button>
    </div>
  );
}
