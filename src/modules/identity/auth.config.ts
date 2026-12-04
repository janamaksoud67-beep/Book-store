import type { NextAuthConfig } from 'next-auth';

/** Edge-safe part of the config (used by proxy.ts for optimistic redirects only). */
export const authConfig = {
  pages: { signIn: '/login' },
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7 },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      if (request.nextUrl.pathname.startsWith('/admin')) return !!auth?.user;
      return true;
    },
  },
} satisfies NextAuthConfig;
