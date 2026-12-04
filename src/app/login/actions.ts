'use server';
import { AuthError } from 'next-auth';
import { signIn } from '@/modules/identity/server';

export async function loginAction(_prev: string | null, form: FormData): Promise<string | null> {
  try {
    await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirectTo: '/admin' });
    return null;
  } catch (e) {
    if (e instanceof AuthError) {
      const code = (e as AuthError & { code?: string }).code;
      if (code === 'rate_limited') return 'محاولات كثيرة. انتظر 10 دقائق ثم حاول مجدداً.';
      if (code === 'verify_email') return 'أرسلنا رابط تأكيد إلى بريدك الإلكتروني. افتح الرابط ثم سجّل الدخول مجدداً.';
      if (code === 'no_role') return 'هذا الحساب غير مرتبط بالإدارة أو بأي متجر أو بيكر أو درايفر.';
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    }
    throw e; // redirect on success is implemented as a thrown NEXT_REDIRECT
  }
}
