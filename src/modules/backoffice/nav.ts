import { canManageAny, type StaffRoles } from '@/modules/identity';

export type NavIcon = 'orders' | 'history' | 'stores' | 'products' | 'import' | 'global' | 'messages' | 'audit' | 'settings' | 'content';
export interface NavItem { href: string; label: string; icon: NavIcon; group: 'work' | 'catalog' | 'system'; badge?: 'unread' }

const ALL: (NavItem & { need: 'staff' | 'manager' | 'admin' })[] = [
  { href: '/admin', label: 'الطلبات', icon: 'orders', group: 'work', need: 'staff' },
  { href: '/admin/history', label: 'سجل الطلبات', icon: 'history', group: 'work', need: 'staff' },
  { href: '/admin/products', label: 'المنتجات', icon: 'products', group: 'catalog', need: 'manager' },
  { href: '/admin/stores', label: 'المتاجر', icon: 'stores', group: 'catalog', need: 'manager' },
  { href: '/admin/import', label: 'استيراد / تصدير', icon: 'import', group: 'catalog', need: 'manager' },
  { href: '/admin/global', label: 'كتالوج غلوبال', icon: 'global', group: 'catalog', need: 'manager' },
  { href: '/admin/messages', label: 'الرسائل', icon: 'messages', group: 'system', need: 'admin', badge: 'unread' },
  { href: '/admin/audit', label: 'سجل التعديلات', icon: 'audit', group: 'system', need: 'manager' },
  { href: '/admin/content', label: 'محتوى الموقع', icon: 'content', group: 'system', need: 'admin' },
  { href: '/admin/settings', label: 'الثيمات والألوان', icon: 'settings', group: 'system', need: 'admin' },
];

export const GROUP_LABEL: Record<NavItem['group'], string> = { work: 'العمل اليومي', catalog: 'الكتالوج', system: 'النظام' };

/** Navigation filtered by role. The pages enforce the same rules server-side. */
export function navFor(u: StaffRoles): NavItem[] {
  return ALL.filter(i => i.need === 'staff' || (i.need === 'manager' && canManageAny(u)) || (i.need === 'admin' && u.isSuperAdmin)).map(({ need: _n, ...i }) => i);
}

/** Primary destinations for the mobile tab bar (≤4 + "More"). */
export function tabsFor(items: NavItem[]): NavItem[] {
  const order = ['/admin', '/admin/products', '/admin/stores', '/admin/history'];
  return order.map(h => items.find(i => i.href === h)).filter((x): x is NavItem => !!x).slice(0, 4);
}

export const isActive = (pathname: string, href: string) => (href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`));
