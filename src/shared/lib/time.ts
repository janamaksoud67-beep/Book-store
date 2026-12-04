import { SITE } from '@/shared/config/site';

/** Minutes since midnight in Beirut (stores' hours are local). */
export function beirutMinutesNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: SITE.timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const h = Number(parts.find(p => p.type === 'hour')?.value) % 24;
  const m = Number(parts.find(p => p.type === 'minute')?.value);
  return h * 60 + m;
}

export function beirutMonth(now = new Date()) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: SITE.timeZone, month: 'numeric' }).format(now));
}

/** YYYY-MM-DD in Beirut — used for "today" dashboards so they don't depend on server timezone. */
export function beirutDayKey(ts: number = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SITE.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
}

export function addMonthsClamped(date: Date, months: number) {
  const target = date.getMonth() + months;
  const year = date.getFullYear() + Math.floor(target / 12);
  const month = ((target % 12) + 12) % 12;
  const maxDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(date.getDate(), maxDay), date.getHours(), date.getMinutes(), date.getSeconds());
}

export function parseDateInput(val: unknown) {
  const parts = String(val ?? '').trim().split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59);
}

export function toDateInput(ts?: number | null) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const fmtDate = (ts: number, lang: 'ar' | 'en' = 'ar') =>
  new Date(ts).toLocaleDateString(lang === 'en' ? 'en-GB' : 'ar-LB', { timeZone: SITE.timeZone });
export const fmtDateTime = (ts: number, lang: 'ar' | 'en' = 'ar') =>
  new Date(ts).toLocaleString(lang === 'en' ? 'en-GB' : 'ar-LB', { timeZone: SITE.timeZone, dateStyle: 'short', timeStyle: 'short' });
