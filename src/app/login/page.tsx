import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getStaff } from '@/modules/identity/server';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'دخول الإدارة', robots: { index: false } };

export default async function LoginPage() {
  if (await getStaff()) redirect('/admin');
  return <LoginForm />;
}
