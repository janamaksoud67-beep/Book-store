import 'server-only';
import { redirect } from 'next/navigation';
import { ActionError } from '@/shared/lib/result';
import { auth } from './auth';
import { canManageAny, canManageStore, hasAnyRole, orderStoreIds, type StaffUser } from './types';

export async function getStaff(): Promise<StaffUser | null> {
  const s = await auth();
  const u = s?.user;
  if (!u?.uid || !hasAnyRole(u)) return null;
  return { uid: u.uid, email: u.email, isSuperAdmin: u.isSuperAdmin, ownedStoreIds: u.ownedStoreIds, pickerStoreIds: u.pickerStoreIds, driverStoreIds: u.driverStoreIds };
}

/** For pages: redirects to /login when not signed in. */
export async function requireStaffPage() {
  const u = await getStaff();
  if (!u) redirect('/login');
  return u;
}

/** For pages restricted to managers (admin / store owner). */
export async function requireManagerPage() {
  const u = await requireStaffPage();
  if (!canManageAny(u)) redirect('/admin');
  return u;
}

export async function requireAdminPage() {
  const u = await requireStaffPage();
  if (!u.isSuperAdmin) redirect('/admin');
  return u;
}

/* ── For server actions: throw ActionError (never trust client-side checks) ── */
export async function requireStaff() {
  const u = await getStaff();
  if (!u) throw new ActionError('انتهت الجلسة، سجّل الدخول مجدداً.');
  return u;
}
export async function requireSuperAdmin() {
  const u = await requireStaff();
  if (!u.isSuperAdmin) throw new ActionError('هذه العملية متاحة للمدير العام فقط.');
  return u;
}
export async function requireManager() {
  const u = await requireStaff();
  if (!canManageAny(u)) throw new ActionError('لا تملك صلاحية الإدارة.');
  return u;
}
export async function requireStoreManager(storeId: string) {
  const u = await requireStaff();
  if (!canManageStore(u, storeId)) throw new ActionError('لا تملك صلاحية إدارة هذا المتجر.');
  return u;
}
export function canSeeOrdersOf(u: StaffUser, storeId: string) {
  return u.isSuperAdmin || orderStoreIds(u).includes(storeId);
}
