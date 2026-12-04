export interface StaffRoles {
  isSuperAdmin: boolean;
  ownedStoreIds: string[];
  pickerStoreIds: string[];
  driverStoreIds: string[];
}

export interface StaffUser extends StaffRoles {
  uid: string;
  email: string;
}

export type StaffKind = 'admin' | 'owner' | 'picker' | 'driver';

export const kindOf = (r: StaffRoles): StaffKind =>
  r.isSuperAdmin ? 'admin' : r.ownedStoreIds.length ? 'owner' : r.pickerStoreIds.length ? 'picker' : 'driver';

export const hasAnyRole = (r: StaffRoles) =>
  r.isSuperAdmin || r.ownedStoreIds.length + r.pickerStoreIds.length + r.driverStoreIds.length > 0;

export const canManageStore = (r: StaffRoles, storeId: string) => r.isSuperAdmin || r.ownedStoreIds.includes(storeId);

export const canManageAny = (r: StaffRoles) => r.isSuperAdmin || r.ownedStoreIds.length > 0;

/** Every store whose orders this user can see (owner + picker + driver). */
export const orderStoreIds = (r: StaffRoles) => [...new Set([...r.ownedStoreIds, ...r.pickerStoreIds, ...r.driverStoreIds])];

export const KIND_LABEL: Record<StaffKind, string> = { admin: 'مدير عام', owner: 'صاحب متجر', picker: 'بيكر (تحضير)', driver: 'درايفر (توصيل)' };
