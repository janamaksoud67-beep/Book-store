'use client';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, LayoutGrid } from 'lucide-react';

export interface NavCategory { name: string; count: number }

/** Header categories: text dropdown on desktop, icon + full-width panel on mobile. */
export function CategoriesMenu({ cats, lang, compact }: { cats: NavCategory[]; lang: 'ar' | 'en'; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const path = usePathname();
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) { setSeenPath(path); setOpen(false); }

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!cats.length) return null;
  const label = lang === 'en' ? 'Categories' : 'الأقسام';
  return (
    <div className={`cats-menu${compact ? ' cats-menu--compact' : ''}`} ref={ref}>
      <button type="button" className={compact ? 'icon-btn icon-btn--plain' : 'cats-trigger'} aria-expanded={open} aria-controls={id} aria-label={compact ? label : undefined} onClick={() => setOpen(o => !o)}>
        {compact ? <LayoutGrid /> : <>{label}<ChevronDown aria-hidden /></>}
      </button>
      {open && (
        <div className="cats-panel" id={id}>
          <p className="cats-title">{label}</p>
          <ul>
            {cats.map(c => (
              <li key={c.name}>
                <Link href={`/explore?cat=${encodeURIComponent(c.name)}`} onClick={() => setOpen(false)}>
                  <span>{c.name}</span><small className="num">{c.count}</small>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/explore" className="cats-all" onClick={() => setOpen(false)}>{lang === 'en' ? 'All products' : 'كل المنتجات'}</Link>
        </div>
      )}
    </div>
  );
}
