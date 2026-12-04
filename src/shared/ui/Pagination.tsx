import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageWindow } from '@/shared/lib/paginate';

/** URL-driven pager (works in server and client components). Other query params are kept. */
export function Pagination({ base, params = {}, page, pages, label = 'الصفحات' }: {
  base: string; params?: Record<string, string | undefined>; page: number; pages: number; label?: string;
}) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const u = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && u.set(k, v));
    if (n > 1) u.set('page', String(n));
    const s = u.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    <nav className="pagination" aria-label={label}>
      {page > 1 ? <Link className="pg-btn pg-arrow" href={href(page - 1)} aria-label="السابق" scroll={false}><ChevronRight aria-hidden /></Link> : <span className="pg-btn pg-arrow" aria-hidden><ChevronRight /></span>}
      {pageWindow(page, pages).map((n, i) => n == null
        ? <span key={`gap${i}`} className="pg-gap" aria-hidden>…</span>
        : <Link key={n} className="pg-btn num" href={href(n)} aria-current={n === page ? 'page' : undefined} scroll={false}>{n}</Link>)}
      {page < pages ? <Link className="pg-btn pg-arrow" href={href(page + 1)} aria-label="التالي" scroll={false}><ChevronLeft aria-hidden /></Link> : <span className="pg-btn pg-arrow" aria-hidden><ChevronLeft /></span>}
    </nav>
  );
}
