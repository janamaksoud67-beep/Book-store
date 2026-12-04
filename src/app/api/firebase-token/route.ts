import { NextResponse } from 'next/server';
import { getStaff } from '@/modules/identity/server';
import { orderStoreIds } from '@/modules/identity';
import { adminAuth } from '@/shared/firebase/admin';

/**
 * Mints a short-lived Firebase custom token for the signed-in staff member so the admin board
 * can subscribe to orders in realtime. Claims scope what Firestore security rules allow them to read.
 */
export async function POST() {
  const u = await getStaff();
  if (!u) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const token = await adminAuth().createCustomToken(u.uid, { fa: u.isSuperAdmin, st: orderStoreIds(u).slice(0, 50) });
  return NextResponse.json({ token }, { headers: { 'Cache-Control': 'no-store' } });
}
