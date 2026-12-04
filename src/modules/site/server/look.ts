import 'server-only';
import { cache } from 'react';
import { getPrefs } from '@/shared/i18n/prefs.server';
import type { Lang, Theme } from '@/shared/i18n/dict';
import { themeCss } from '../themes';
import { getActiveTheme } from './config';

/** Resolves language/mode: explicit user choice → store default → site default (Arabic, light) + the live site theme. */
export const getLook = cache(async (storeDefaults?: { lang: Lang; theme: Theme } | null) => {
  const [prefs, { theme, cfg }] = await Promise.all([getPrefs(), getActiveTheme()]);
  return {
    lang: (prefs.lang ?? storeDefaults?.lang ?? 'ar') as Lang,
    theme: (prefs.theme ?? storeDefaults?.theme ?? 'light') as Theme,
    siteTheme: theme,
    themeCss: themeCss(theme),
    welcomeText: cfg.welcomeText,
  };
});
