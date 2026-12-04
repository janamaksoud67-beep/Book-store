'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, ExternalLink } from 'lucide-react';
import { Logo } from '@/shared/ui/Logo';
import { GROUP_LABEL, isActive, type NavItem } from '../nav';
import { NavGlyph } from './icons';
import { logoutAction } from '../server/actions';

export function AdminSidebar({ items, email, roleLabel, unread }: { items: NavItem[]; email: string; roleLabel: string; unread: number }) {
  const path = usePathname();
  const groups = (['work', 'catalog', 'system'] as const).map(g => [g, items.filter(i => i.group === g)] as const).filter(([, l]) => l.length);
  return (
    <aside className="admin-side" aria-label="قائمة الإدارة">
      <Logo href="/admin" sub="لوحة الإدارة" />
      <nav className="admin-nav">
        {groups.map(([g, list]) => (
          <div key={g} style={{ display: 'contents' }}>
            <div className="group">{GROUP_LABEL[g]}</div>
            {list.map(i => (
              <Link key={i.href} href={i.href} aria-current={isActive(path, i.href) ? 'page' : undefined}>
                <NavGlyph name={i.icon} /> {i.label}
                {i.badge === 'unread' && unread > 0 && <span className="count num">{unread}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div style={{ marginTop: 'auto', display: 'grid', gap: 8 }}>
        <Link className="btn btn--ghost btn--sm" href="/" target="_blank"><ExternalLink aria-hidden /> فتح المتجر</Link>
        <div className="who">
          <span className="avatar">{email.slice(0, 1)}</span>
          <div style={{ minWidth: 0, flex: 1 }}><strong style={{ display: 'block', fontSize: 14 }}>{roleLabel}</strong><span className="hint" dir="ltr" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{email}</span></div>
          <form action={logoutAction}><button className="icon-btn icon-btn--plain" aria-label="تسجيل الخروج" title="تسجيل الخروج"><LogOut /></button></form>
        </div>
      </div>
    </aside>
  );
}
