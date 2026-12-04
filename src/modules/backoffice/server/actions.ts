'use server';
import { signOut } from '@/modules/identity/server';

export async function logoutAction() {
  await signOut({ redirectTo: '/login' });
}
