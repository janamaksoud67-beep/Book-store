'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, ArrowLeft, Search, ShoppingBag, Moon, Sun, Languages, Package } from 'lucide-react';
import { Logo } from '@/shared/ui/Logo';
import { cartCount, useCart } from '@/modules/ordering/client';
import { t, type Lang, type Theme } from '@/shared/i18n/dict';
import { setPref } from './prefs';
import { CategoriesMenu, type NavCategory } from './CategoriesMenu';

/** Desktop: full navigation. Mobile: app bar — logo on root tabs, back button + title on inner pages. */
export function AppHeader({ lang, theme, cats = [] }: { lang: Lang; theme: Theme; cats?: NavCategory[] }) {
  const d = t(lang);
  const path = usePathname();
  const router = useRouter();
  const count = cartCount(useCart());
  const isRootTab = ['/', '/explore', '/cart', '/orders', '/account'].includes(path);
  const Back = lang === 'en' ? ArrowLeft : ArrowRight;
  const nav = [
    { href: '/', label: d.navStores }, { href: '/explore', label: d.navExplore }, { href: '/about', label: d.navAbout }, { href: '/contact', label: d.navContact },
  ];
  const toggleTheme = () => { setPref('fy_theme', theme === 'dark' ? 'light' : 'dark'); router.refresh(); };
  const toggleLang = () => { setPref('fy_lang', lang === 'en' ? 'ar' : 'en'); router.refresh(); };

  return (
    <header className="app-header">
      <div className="container bar">
        {!isRootTab && (
          <button type="button" className="icon-btn icon-btn--plain hide-desktop" aria-label={d.back} onClick={() => (history.length > 1 ? router.back() : router.push('/'))}>
            <Back />
          </button>
        )}
        <span className={isRootTab ? '' : 'hide-mobile'}><Logo sub={`${d.locSub} ${d.locMain}`} /></span>
        <nav className="desk-nav hide-mobile" aria-label="main">
          {nav.slice(0, 2).map(n => <Link key={n.href} href={n.href} aria-current={(n.href === '/' ? path === '/' : path.startsWith(n.href)) ? 'page' : undefined}>{n.label}</Link>)}
          <CategoriesMenu cats={cats} lang={lang} />
          {nav.slice(2).map(n => <Link key={n.href} href={n.href} aria-current={path.startsWith(n.href) ? 'page' : undefined}>{n.label}</Link>)}
        </nav>
        <div className="header-actions">
          <span className="hide-desktop"><CategoriesMenu cats={cats} lang={lang} compact /></span>
          <Link href="/explore?focus=1" className="icon-btn icon-btn--plain hide-desktop" aria-label={d.search}><Search /></Link>
          <button type="button" className="icon-btn icon-btn--plain" onClick={toggleLang} aria-label={d.language}><Languages /></button>
          <button type="button" className="icon-btn icon-btn--plain hide-mobile" onClick={toggleTheme} aria-label={d.theme}>{theme === 'dark' ? <Sun /> : <Moon />}</button>
          <Link href="/orders" className="icon-btn icon-btn--plain hide-mobile" aria-label={d.myOrders}><Package /></Link>
          <Link href="/cart" className="icon-btn icon-btn--cart hide-mobile" data-cart-target aria-label={d.navCart}><ShoppingBag />{count > 0 && <span key={count} className="dot-badge">{count}</span>}</Link>
        </div>
      </div>
    </header>
  );
}
