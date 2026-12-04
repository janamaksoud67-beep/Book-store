import 'server-only';
import { cookies } from 'next/headers';
import type { Lang, Theme } from './dict';

export const PREF_LANG = 'fy_lang';
export const PREF_THEME = 'fy_theme';

/** Explicit user preferences (cookies). `null` means "use the store / site default". */
export async function getPrefs(): Promise<{ lang: Lang | null; theme: Theme | null }> {
  const c = await cookies();
  const l = c.get(PREF_LANG)?.value, th = c.get(PREF_THEME)?.value;
  return { lang: l === 'en' || l === 'ar' ? l : null, theme: th === 'dark' || th === 'light' ? th : null };
}
