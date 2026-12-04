'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { LogIn, Mail, Lock } from 'lucide-react';
import { LogoMark } from '@/shared/ui/Logo';
import { loginAction } from './actions';

export function LoginForm() {
  const [error, action, pending] = useActionState(loginAction, null);
  return (
    <div className="login-wrap" dir="rtl" lang="ar">
      <form action={action} className="login-card fade-in">
        <div className="row" style={{ gap: 12 }}><LogoMark /><div><h1 style={{ fontSize: 22 }}>لوحة فيحاء</h1><p className="hint">إدارة · صاحب متجر · بيكر · درايفر</p></div></div>
        <div className="field">
          <label htmlFor="email"><Mail width={15} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden /> البريد الإلكتروني</label>
          <input id="email" name="email" type="email" required autoComplete="username" dir="ltr" autoFocus />
        </div>
        <div className="field">
          <label htmlFor="password"><Lock width={15} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden /> كلمة المرور</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" dir="ltr" />
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn--lg btn--block" disabled={pending}><LogIn aria-hidden /> {pending ? 'جارٍ الدخول…' : 'دخول'}</button>
        <Link href="/" className="hint" style={{ textAlign: 'center' }}>العودة إلى المتجر</Link>
      </form>
    </div>
  );
}
