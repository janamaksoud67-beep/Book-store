'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, ShoppingBag, Package, UserRound } from 'lucide-react';
import { cartCount, useCart } from '@/modules/ordering/client';
import { t, type Lang } from '@/shared/i18n/dict';

export function BottomNav({ lang }: { lang: Lang }) {
  const d = t(lang);
  const path = usePathname();
  const count = cartCount(useCart());
  const items = [
    { href: '/', label: d.navHome, icon: Home, match: (p: string) => p === '/' || p.startsWith('/stores') },
    { href: '/explore', label: d.navExplore, icon: Compass, match: (p: string) => p.startsWith('/explore') || p.startsWith('/products') },
    { href: '/cart', label: d.navCart, icon: ShoppingBag, match: (p: string) => p.startsWith('/cart'), badge: count },
    { href: '/orders', label: d.navOrders, icon: Package, match: (p: string) => p.startsWith('/orders') },
    { href: '/account', label: d.navAccount, icon: UserRound, match: (p: string) => ['/account', '/about', '/contact'].some(x => p.startsWith(x)) },
  ];
  return (
    <nav className="bottom-nav" aria-label="main">
      {items.map(({ href, label, icon: Icon, match, badge }) => (
        <Link key={href} href={href} aria-current={match(path) ? 'page' : undefined} data-cart-target={href === '/cart' ? '' : undefined}>
          <span className="ic"><Icon aria-hidden /></span>
          <span>{label}</span>
          {badge ? <span key={badge} className="nav-badge">{badge}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
