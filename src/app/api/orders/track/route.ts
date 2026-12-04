import { NextResponse } from 'next/server';
import { trackOrders } from '@/modules/ordering/server';
import { clientIp, rateLimit } from '@/shared/lib/rate-limit';

/** Customer order tracking: returns status only for the (unguessable) ids the device already holds. */
export async function POST(req: Request) {
  if (!(await rateLimit('track', await clientIp(), 60, '10 m'))) return NextResponse.json({ orders: [] }, { status: 429 });
  let ids: unknown;
  try { ({ ids } = await req.json()); } catch { return NextResponse.json({ orders: [] }, { status: 400 }); }
  if (!Array.isArray(ids)) return NextResponse.json({ orders: [] }, { status: 400 });
  const orders = await trackOrders(ids.map(String));
  return NextResponse.json({ orders }, { headers: { 'Cache-Control': 'no-store' } });
}
