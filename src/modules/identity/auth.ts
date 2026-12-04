import 'server-only';
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import { clientIp, rateLimit } from '@/shared/lib/rate-limit';
import { authConfig } from './auth.config';
import { adminAuth } from '@/shared/firebase/admin';
import { sendVerificationEmail, verifyFirebasePassword } from './firebase-password';
import { resolveRoles } from './roles';
import { hasAnyRole, type StaffRoles } from './types';

class TooManyAttempts extends CredentialsSignin { code = 'rate_limited'; }
class NoRole extends CredentialsSignin { code = 'no_role'; }
class VerifyEmail extends CredentialsSignin { code = 'verify_email'; }

/**
 * Store roles are granted by email address. Anyone can create a Firebase account for an address that is
 * assigned to a store but not yet registered, so accounts created after this cut-off must verify their
 * email before an email-based role counts. Accounts that existed before it keep working unchanged.
 */
const EMAIL_TRUST_CUTOFF = Date.UTC(2026, 11, 5);

const credentials = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });
const ROLE_TTL_MS = 5 * 60 * 1000;

declare module 'next-auth' {
  interface User extends Partial<StaffRoles> { uid?: string }
  interface Session { user: StaffRoles & { uid: string; email: string; name?: string | null } }
}
declare module '@auth/core/jwt' {
  interface JWT extends Partial<StaffRoles> { uid?: string; rolesAt?: number }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentials.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        const ip = await clientIp();
        if (!(await rateLimit('login', `${ip}:${email}`, 8, '10 m'))) throw new TooManyAttempts();
        const user = await verifyFirebasePassword(email, password);
        if (!user) return null;
        const roles = await resolveRoles(user.uid, user.email);
        if (!hasAnyRole(roles)) throw new NoRole();
        if (!roles.isSuperAdmin) {
          const account = await adminAuth().getUser(user.uid);
          const createdAt = Date.parse(account.metadata.creationTime);
          if (!account.emailVerified && !(createdAt < EMAIL_TRUST_CUTOFF)) {
            await sendVerificationEmail(user.idToken);
            throw new VerifyEmail();
          }
        }
        return { id: user.uid, uid: user.uid, email: user.email, ...roles };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user?.uid) {
        Object.assign(token, {
          uid: user.uid, isSuperAdmin: !!user.isSuperAdmin, ownedStoreIds: user.ownedStoreIds ?? [],
          pickerStoreIds: user.pickerStoreIds ?? [], driverStoreIds: user.driverStoreIds ?? [], rolesAt: Date.now(),
        });
      } else if (token.uid && Date.now() - (token.rolesAt ?? 0) > ROLE_TTL_MS) {
        // Store assignments can change at any time: refresh roles periodically.
        try {
          const roles = await resolveRoles(token.uid, token.email ?? '');
          if (!hasAnyRole(roles)) return null;
          Object.assign(token, roles, { rolesAt: Date.now() });
        } catch { /* keep previous roles on transient failure */ }
      }
      return token;
    },
    session({ session, token }) {
      session.user = {
        ...session.user,
        uid: token.uid ?? '', email: token.email ?? '',
        isSuperAdmin: !!token.isSuperAdmin, ownedStoreIds: token.ownedStoreIds ?? [],
        pickerStoreIds: token.pickerStoreIds ?? [], driverStoreIds: token.driverStoreIds ?? [],
      };
      return session;
    },
  },
});
