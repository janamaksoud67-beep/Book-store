import Link from 'next/link';
import { ChevronRight, ExternalLink, LogOut } from 'lucide-react';
import { GROUP_LABEL, type NavItem } from '../nav';
import { NavGlyph } from './icons';
import { logoutAction } from '../server/actions';

export function MoreMenu({ items, email, roleLabel, unread }: { items: NavItem[]; email: string; roleLabel: string; unread: number }) {
  const groups = (['work', 'catalog', 'system'] as const).map(g => [g, items.filter(i => i.group === g)] as const).filter(([, l]) => l.length);
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="list-group"><div className="list-item"><span className="avatar">{email.slice(0, 1)}</span><div style={{ flex: 1, minWidth: 0 }}><strong>{roleLabel}</strong><div className="hint" dir="ltr">{email}</div></div></div></div>
      {groups.map(([g, list]) => (
        <section key={g} className="stack" style={{ gap: 6 }}>
          <h2 className="hint" style={{ paddingInline: 6 }}>{GROUP_LABEL[g]}</h2>
          <div className="list-group">
            {list.map(i => (
              <Link key={i.href} href={i.href} className="list-item">
                <NavGlyph name={i.icon} /><span style={{ flex: 1 }}>{i.label}</span>
                {i.badge === 'unread' && unread > 0 && <span className="pill pill--bad num">{unread}</span>}
                <ChevronRight className="chev" aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      ))}
      <div className="list-group">
        <Link href="/" target="_blank" className="list-item"><ExternalLink aria-hidden /><span style={{ flex: 1 }}>فتح المتجر</span></Link>
        <form action={logoutAction}><button className="list-item" style={{ width: '100%', color: 'var(--bad)' }}><LogOut aria-hidden /><span style={{ flex: 1, textAlign: 'start' }}>تسجيل الخروج</span></button></form>
      </div>
    </div>
  );
}
