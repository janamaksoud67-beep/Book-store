'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { isActive, tabsFor, type NavItem } from '../nav';
import { NavGlyph } from './icons';

/** Mobile bottom tab bar — the admin feels like an app on phones. */
export function AdminTabs({ items, unread }: { items: NavItem[]; unread: number }) {
  const path = usePathname();
  const tabs = tabsFor(items);
  const moreActive = !tabs.some(t => isActive(path, t.href));
  return (
    <nav className="admin-tabs" aria-label="التنقل">
      {tabs.map(t => (
        <Link key={t.href} href={t.href} aria-current={isActive(path, t.href) ? 'page' : undefined}><NavGlyph name={t.icon} />{t.label}</Link>
      ))}
      <Link href="/admin/more" aria-current={moreActive ? 'page' : undefined}>
        <Menu aria-hidden />المزيد
        {unread > 0 && <span className="nav-badge num">{unread}</span>}
      </Link>
    </nav>
  );
}
