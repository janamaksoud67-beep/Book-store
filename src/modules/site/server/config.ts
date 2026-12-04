import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { beirutMonth } from '@/shared/lib/time';
import { contentReader } from '../content';
import { activeThemeId, BUILTIN_THEMES, DEFAULT_MONTHS, DEFAULT_SCHEDULE, HEX, PALETTE_KEYS, type Palette, type ScheduleConfig, type SiteTheme } from '../themes';

export const SITE_TAG = 'site-config';

const cleanPalette = (raw: unknown, fallback: Palette): Palette => {
  const r = (raw ?? {}) as Record<string, unknown>;
  return Object.fromEntries(PALETTE_KEYS.map(k => [k, typeof r[k] === 'string' && HEX.test(r[k] as string) ? r[k] : fallback[k]])) as unknown as Palette;
};
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);

/** Built-ins (with admin edits applied) + custom themes. Stored in bs_site_config/themes as { items: { [id]: theme } }. */
export const getThemes = cache(
  unstable_cache(
    async (): Promise<SiteTheme[]> => {
      try {
        const doc = await adminDb().collection(COL.config).doc('themes').get();
        const items = (doc.get('items') ?? {}) as Record<string, Record<string, unknown>>;
        const merge = (base: SiteTheme, raw?: Record<string, unknown>): SiteTheme => raw ? {
          ...base,
          nameAr: str(raw.nameAr, base.nameAr), nameEn: str(raw.nameEn, base.nameEn), badgeAr: str(raw.badgeAr, base.badgeAr), badgeEn: str(raw.badgeEn, base.badgeEn),
          taglineAr: str(raw.taglineAr, base.taglineAr), taglineEn: str(raw.taglineEn, base.taglineEn),
          light: cleanPalette(raw.light, base.light), dark: cleanPalette(raw.dark, base.dark), updatedAtMs: Number(raw.updatedAtMs) || undefined,
        } : base;
        const builtins = BUILTIN_THEMES.map(b => merge(b, items[b.id]));
        const custom = Object.entries(items).filter(([id]) => !BUILTIN_THEMES.some(b => b.id === id))
          .map(([id, raw]) => merge({ ...BUILTIN_THEMES[0], id, builtin: false }, raw));
        return [...builtins, ...custom.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0))];
      } catch (e) {
        console.error('[themes]', e);
        return BUILTIN_THEMES;
      }
    },
    ['site-themes-v1'],
    { tags: [SITE_TAG], revalidate: 3600 },
  ),
);

/** Theme schedule (bs_site_config/seasonal — same doc the old site used). */
export const getScheduleConfig = cache(
  unstable_cache(
    async (): Promise<ScheduleConfig> => {
      try {
        const doc = await adminDb().collection(COL.config).doc('seasonal').get();
        if (!doc.exists) return DEFAULT_SCHEDULE;
        const d = doc.data()!;
        const months: Record<number, string> = { ...DEFAULT_MONTHS };
        Object.entries(d.months ?? {}).forEach(([m, k]) => { if (typeof k === 'string' && k) months[Number(m)] = k; });
        return { mode: typeof d.mode === 'string' && d.mode ? d.mode : 'auto', welcomeText: String(d.welcomeText ?? ''), months };
      } catch (e) {
        console.error('[site-config]', e);
        return DEFAULT_SCHEDULE;
      }
    },
    ['seasonal-config-v3'],
    { tags: [SITE_TAG], revalidate: 3600 },
  ),
);

export const getActiveTheme = cache(async () => {
  const [themes, cfg] = await Promise.all([getThemes(), getScheduleConfig()]);
  const id = activeThemeId(cfg, new Set(themes.map(t => t.id)), beirutMonth(new Date()));
  return { theme: themes.find(t => t.id === id) ?? themes[0], cfg, themes };
});

/** Admin-edited website text (bs_site_config/content → { values: { key: { ar, en } } }). */
export const getContentValues = cache(
  unstable_cache(
    async (): Promise<Record<string, { ar: string; en: string }>> => {
      try {
        const doc = await adminDb().collection(COL.config).doc('content').get();
        return (doc.get('values') ?? {}) as Record<string, { ar: string; en: string }>;
      } catch (e) {
        console.error('[content]', e);
        return {};
      }
    },
    ['site-content-v1'],
    { tags: [SITE_TAG], revalidate: 3600 },
  ),
);

export async function getSiteContent() {
  return contentReader(await getContentValues());
}
