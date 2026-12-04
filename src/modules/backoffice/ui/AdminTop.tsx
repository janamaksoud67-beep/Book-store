import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** Page header: sticky app bar on mobile (with back button on inner pages), title row on desktop. */
export function AdminTop({ title, back, actions }: { title: string; back?: string; actions?: React.ReactNode }) {
  return (
    <header className="admin-top">
      <div className="bar">
        {back && <Link href={back} className="icon-btn icon-btn--plain" aria-label="رجوع"><ArrowRight /></Link>}
        <h1>{title}</h1>
        {actions && <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>{actions}</div>}
      </div>
    </header>
  );
}
