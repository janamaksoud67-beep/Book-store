import NextAuth from 'next-auth';
import type { NextFetchEvent, NextRequest } from 'next/server';
import { authConfig } from '@/modules/identity/client';

/** Edge gate for /admin: unauthenticated users go to /login. Pages and actions re-check roles server-side. */
const { auth } = NextAuth(authConfig);
const gate = auth as unknown as (req: NextRequest, ev: NextFetchEvent) => Promise<Response | undefined>;

export function proxy(req: NextRequest, ev: NextFetchEvent) {
  return gate(req, ev);
}

export const config = { matcher: ['/admin/:path*'] };
