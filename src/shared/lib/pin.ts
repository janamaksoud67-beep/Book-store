import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { serverEnv } from '@/shared/config/env';
import { ActionError } from './result';

/** Destructive actions require the PIN, compared server-side in constant time. */
export function assertPin(pin: unknown) {
  const expected = serverEnv().DELETE_PIN;
  if (!expected) throw new ActionError('لم يتم ضبط كلمة سر الحذف (DELETE_PIN) على الخادم.');
  const a = Buffer.from(String(pin ?? '')), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ActionError('كلمة السر غير صحيحة.');
}
