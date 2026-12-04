import 'server-only';
import { serverEnv } from '@/shared/config/env';

/**
 * Verifies an email/password against the project's existing Firebase Auth users
 * (Identity Toolkit REST). Staff keep their current passwords — no migration needed.
 */
export async function verifyFirebasePassword(email: string, password: string): Promise<{ uid: string; email: string; idToken: string } | null> {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${serverEnv().NEXT_PUBLIC_FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
      cache: 'no-store',
    },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { localId?: string; email?: string; idToken?: string };
  return data.localId ? { uid: data.localId, email: (data.email || email).toLowerCase(), idToken: data.idToken ?? '' } : null;
}

/** Asks Firebase to email the user a verification link (uses the session token from the password check). */
export async function sendVerificationEmail(idToken: string) {
  if (!idToken) return;
  await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${serverEnv().NEXT_PUBLIC_FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestType: 'VERIFY_EMAIL', idToken }),
    cache: 'no-store',
  }).catch(() => undefined);
}
