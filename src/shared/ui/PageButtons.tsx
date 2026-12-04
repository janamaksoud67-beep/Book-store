'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { paginate, pageWindow } from '@/shared/lib/paginate';

/**
 * Client-side paging for lists already filtered in the browser.
 * `resetKey` (e.g. the active filters) sends the list back to page 1 when it changes.
 */
export function usePage<T>(list: readonly T[], size: number, resetKey = '') {
  const [state, setState] = useState({ page: 1, key: resetKey });
  if (state.key !== resetKey) setState({ page: 1, key: resetKey });
  const r = paginate(list, state.key === resetKey ? state.page : 1, size);
  return { ...r, setPage: (page: number) => setState({ page, key: resetKey }) };
}

export function PageButtons({ page, pages, onPage, label = 'الصفحات' }: { page: number; pages: number; onPage: (n: number) => void; label?: string }) {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label={label}>
      <button type="button" className="pg-btn pg-arrow" disabled={page <= 1} aria-label="السابق" onClick={() => onPage(page - 1)}><ChevronRight aria-hidden /></button>
      {pageWindow(page, pages).map((n, i) => n == null
        ? <span key={`gap${i}`} className="pg-gap" aria-hidden>…</span>
        : <button key={n} type="button" className="pg-btn num" aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n}</button>)}
      <button type="button" className="pg-btn pg-arrow" disabled={page >= pages} aria-label="التالي" onClick={() => onPage(page + 1)}><ChevronLeft aria-hidden /></button>
    </nav>
  );
}
