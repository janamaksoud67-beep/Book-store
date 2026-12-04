/**
 * Site themes. Built-ins are presets the admin can edit (or reset); custom themes are fully admin-made.
 * A theme is six colours per mode; everything else (soft tints, borders, shadows) is derived in CSS.
 */
export interface Palette { bg: string; surface: string; text: string; muted: string; primary: string; accent: string }
export interface SiteTheme {
  id: string;
  nameAr: string; nameEn: string;
  badgeAr: string; badgeEn: string;      // small label above the home headline
  taglineAr: string; taglineEn: string;  // line under the headline
  light: Palette; dark: Palette;
  builtin?: boolean;
  updatedAtMs?: number;
}
export interface ScheduleConfig { mode: 'auto' | string; welcomeText: string; months: Record<number, string> }

export const PALETTE_KEYS = ['bg', 'surface', 'text', 'muted', 'primary', 'accent'] as const;
export const PALETTE_LABEL: Record<keyof Palette, string> = { bg: 'الخلفية', surface: 'البطاقات', text: 'النص', muted: 'النص الثانوي', primary: 'اللون الأساسي', accent: 'لون التمييز' };
export const HEX = /^#[0-9a-fA-F]{6}$/;

const T = (id: string, nameAr: string, nameEn: string, badgeAr: string, badgeEn: string, taglineAr: string, taglineEn: string, light: Palette, dark: Palette): SiteTheme =>
  ({ id, nameAr, nameEn, badgeAr, badgeEn, taglineAr, taglineEn, light, dark, builtin: true });

/** Default is drawn from Tripoli itself: limestone & sandstone, Mamluk terracotta, orange blossom (al-Fayhaa = the fragrant city). */
export const BUILTIN_THEMES: SiteTheme[] = [
  T('classic', 'الفيحاء (افتراضي)', 'Al-Fayhaa (default)', 'طرابلس الفيحاء', 'Tripoli, al-Fayhaa',
    'من أسواق طرابلس إلى باب بيتك — اطلب مباشرة من متاجر المدينة.', 'From Tripoli’s souks to your door — order straight from the city’s stores.',
    { bg: '#F3EDE3', surface: '#FFFCF7', text: '#1F1A16', muted: '#6B5E53', primary: '#8C3B2E', accent: '#D9822B' },
    { bg: '#14100D', surface: '#1F1915', text: '#F4ECE1', muted: '#C2B4A7', primary: '#E0806A', accent: '#F0A24A' }),
  T('mina', 'الميناء (صيفي)', 'Al-Mina (summer)', 'صيف الميناء', 'Summer in al-Mina',
    'من البحر إلى السوق — متاجر طرابلس والميناء بين يديك.', 'From the sea to the souk — Tripoli & Mina stores at hand.',
    { bg: '#EEF3F4', surface: '#FFFFFF', text: '#13232C', muted: '#4D6370', primary: '#0E5E8A', accent: '#E38B2C' },
    { bg: '#09141C', surface: '#10202C', text: '#ECF6FB', muted: '#A9C1CF', primary: '#4FB3E6', accent: '#F2A54A' }),
  T('ramadan', 'رمضان والعيد', 'Ramadan & Eid', 'رمضان كريم', 'Ramadan Kareem',
    'أجواء رمضان في الفيحاء — طلبات السحور والإفطار بسرعة.', 'Ramadan in al-Fayhaa — suhoor & iftar orders, fast.',
    { bg: '#F2F4EF', surface: '#FDFBF6', text: '#172520', muted: '#4A6058', primary: '#1B5242', accent: '#C99A2E' },
    { bg: '#0C1714', surface: '#13241F', text: '#F7F2E4', muted: '#B7C7C1', primary: '#D9B23C', accent: '#E8C766' }),
  T('christmas', 'الميلاد', 'Christmas', 'أعياد الميلاد', 'Christmas season',
    'زيّنوا البيت من متاجر طرابلس — والتوصيل علينا.', 'Deck the halls from Tripoli’s stores — we deliver.',
    { bg: '#F3F6F3', surface: '#FFFFFF', text: '#192820', muted: '#4A5F54', primary: '#1A5E3B', accent: '#B8322A' },
    { bg: '#0D1812', surface: '#15251C', text: '#F3F8F5', muted: '#B2C7BC', primary: '#E5604A', accent: '#E8B04A' }),
  T('newyear', 'رأس السنة', 'New Year', 'سنة جديدة سعيدة', 'Happy New Year',
    'استقبلوا السنة الجديدة مع متاجر الفيحاء.', 'Welcome the new year with al-Fayhaa’s stores.',
    { bg: '#F4F2EE', surface: '#FFFFFF', text: '#17151F', muted: '#5B5868', primary: '#26224F', accent: '#B8901F' },
    { bg: '#0B0A14', surface: '#16142A', text: '#F5F1E6', muted: '#B9B4C8', primary: '#D8B649', accent: '#9C8CFF' }),
  T('blackfriday', 'الجمعة السوداء', 'Black Friday', 'موسم العروض', 'Deal season',
    'أقوى العروض من متاجر طرابلس — لفترة محدودة.', 'The best deals from Tripoli’s stores — for a limited time.',
    { bg: '#F2F0EC', surface: '#FFFFFF', text: '#141416', muted: '#52525B', primary: '#B91C1C', accent: '#141416' },
    { bg: '#0B0B0D', surface: '#16161A', text: '#F9FAFB', muted: '#B4B7C0', primary: '#F04438', accent: '#F59E0B' }),
  T('spring', 'الربيع', 'Spring', 'زهر الليمون', 'Orange blossom season',
    'موسم زهر الليمون في الفيحاء — تسوّق براحتك.', 'Orange-blossom season in al-Fayhaa — shop at ease.',
    { bg: '#F1F5F0', surface: '#FFFFFF', text: '#19261F', muted: '#4B6156', primary: '#2A6F4E', accent: '#E08A2E' },
    { bg: '#0E1813', surface: '#16251E', text: '#EFF7F2', muted: '#B2C7BC', primary: '#5EC289', accent: '#F2A54A' }),
];

export const DEFAULT_MONTHS: Record<number, string> = { 1: 'newyear', 2: 'classic', 3: 'spring', 4: 'spring', 5: 'classic', 6: 'mina', 7: 'mina', 8: 'mina', 9: 'classic', 10: 'classic', 11: 'blackfriday', 12: 'christmas' };
export const DEFAULT_SCHEDULE: ScheduleConfig = { mode: 'auto', welcomeText: '', months: DEFAULT_MONTHS };
export const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** Which theme is live: a pinned theme, else the month schedule, else the default. */
export function activeThemeId(cfg: ScheduleConfig, ids: Set<string>, month: number): string {
  if (cfg.mode !== 'auto' && ids.has(cfg.mode)) return cfg.mode;
  const k = cfg.months[month] ?? DEFAULT_MONTHS[month];
  return ids.has(k) ? k : 'classic';
}

const vars = (p: Palette) => [
  `--paper:${p.bg}`, `--paper-2:${p.surface}`, `--ink:${p.text}`, `--muted:${p.muted}`, `--bur:${p.primary}`, `--accent:${p.accent}`,
  `--bur-soft:color-mix(in srgb,${p.primary} 13%,transparent)`, `--accent-soft:color-mix(in srgb,${p.accent} 16%,transparent)`,
  `--line:color-mix(in srgb,${p.text} 14%,transparent)`, `--shadow:0 8px 22px color-mix(in srgb,${p.text} 9%,transparent)`,
  `--banner-bg:linear-gradient(135deg,${p.surface} 0%,color-mix(in srgb,${p.primary} 9%,${p.bg}) 100%)`,
].join(';');

/** CSS for a theme. Colours are validated hex values, so the output is safe to inline. */
export function themeCss(t: SiteTheme, scope = ''): string {
  const ok = (p: Palette) => PALETTE_KEYS.every(k => HEX.test(p[k]));
  if (!ok(t.light) || !ok(t.dark)) return '';
  return `${scope}[data-theme="light"]{${vars(t.light)}}${scope}[data-theme="dark"]{${vars(t.dark)}}`;
}
