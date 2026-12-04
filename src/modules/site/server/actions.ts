'use server';

import { updateTag } from 'next/cache';
import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';
import { fail, ok, safe, type Result } from '@/shared/lib/result';
import { requireSuperAdmin } from '@/modules/identity/server';
import { recordAudit } from '@/modules/audit/server';
import { BUILTIN_THEMES, HEX } from '../themes';
import { CONTENT_FIELDS } from '../content';
import { getThemes, SITE_TAG } from './config';

const hex = z.string().regex(HEX, 'لون غير صالح');
const palette = z.object({ bg: hex, surface: hex, text: hex, muted: hex, primary: hex, accent: hex });
const text = (max: number) => z.string().trim().max(max);
const themeInput = z.object({
  id: z.string().regex(/^[a-z0-9-]{2,40}$/).optional(),
  nameAr: text(60).min(1, 'اكتب اسم الثيم'), nameEn: text(60), badgeAr: text(60), badgeEn: text(60), taglineAr: text(160), taglineEn: text(160),
  light: palette, dark: palette,
});
export type ThemeInput = z.input<typeof themeInput>;

const themesDoc = () => adminDb().collection(COL.config).doc('themes');

export async function saveThemeAction(raw: ThemeInput): Promise<Result<{ id: string }>> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    const p = themeInput.safeParse(raw);
    if (!p.success) return fail(p.error.issues[0]?.message ?? 'بيانات غير صالحة.');
    const { id: given, ...data } = p.data;
    const id = given ?? `custom-${Date.now().toString(36)}`;
    await themesDoc().set({ items: { [id]: { ...data, updatedAtMs: Date.now() } }, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await recordAudit(u, { action: given ? 'update' : 'create', entityType: 'config', entityId: `theme:${id}`, title: `ثيم: ${data.nameAr}` });
    updateTag(SITE_TAG);
    return ok({ id });
  });
}

/** Custom theme → deleted. Built-in theme → reset to its original colours. */
export async function deleteThemeAction(id: string): Promise<Result> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    if (!/^[a-z0-9-]{2,40}$/.test(id)) return fail('ثيم غير معروف.');
    
    await themesDoc().set({ items: { [id]: FieldValue.delete() } }, { merge: true });
    // A deleted custom theme can't stay live: fall back to the schedule.
    const sched = adminDb().collection(COL.config).doc('seasonal');
    const cur = await sched.get();
    if (!BUILTIN_THEMES.some(b => b.id === id) && cur.get('mode') === id) await sched.set({ mode: 'auto' }, { merge: true });
    await recordAudit(u, { action: 'delete', entityType: 'config', entityId: `theme:${id}`, title: BUILTIN_THEMES.some(b => b.id === id) ? `استعادة ثيم ${id}` : `حذف ثيم ${id}` });
    updateTag(SITE_TAG);
    return ok(undefined);
  });
}

const scheduleInput = z.object({ mode: z.string().min(1).max(40), welcomeText: text(120), months: z.record(z.string(), z.string().max(40)) });

export async function saveScheduleAction(raw: z.input<typeof scheduleInput>): Promise<Result> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    const p = scheduleInput.safeParse(raw);
    if (!p.success) return fail('إعدادات غير صالحة.');
    const ids = new Set((await getThemes()).map(t => t.id));
    if (p.data.mode !== 'auto' && !ids.has(p.data.mode)) return fail('الثيم المختار غير موجود.');
    if (Object.values(p.data.months).some(k => !ids.has(k))) return fail('أحد الأشهر يشير إلى ثيم غير موجود.');
    await adminDb().collection(COL.config).doc('seasonal').set({ ...p.data, updatedAtMs: Date.now(), updatedAt: FieldValue.serverTimestamp() });
    await recordAudit(u, { action: 'update', entityType: 'config', entityId: 'seasonal', title: `ثيم المنصة: ${p.data.mode === 'auto' ? 'تلقائي' : p.data.mode}` });
    updateTag(SITE_TAG);
    return ok(undefined);
  });
}

const contentValue = z.object({ ar: z.string().max(4000), en: z.string().max(4000) });

/** Saves one content group. Only registered keys are accepted; URLs must be http(s). */
export async function saveContentAction(values: Record<string, { ar: string; en: string }>): Promise<Result> {
  return safe(async () => {
    const u = await requireSuperAdmin();
    const clean: Record<string, { ar: string; en: string }> = {};
    for (const [key, raw] of Object.entries(values ?? {})) {
      const field = CONTENT_FIELDS.get(key);
      const p = contentValue.safeParse(raw);
      if (!field || !p.success) return fail(`حقل غير صالح: ${key}`);
      const max = field.type === 'textarea' ? 4000 : 300;
      const v = { ar: p.data.ar.trim().slice(0, max), en: (field.bilingual ? p.data.en : p.data.ar).trim().slice(0, max) };
      if (field.type === 'url' && v.ar && !/^https:\/\/[^\s]+$/i.test(v.ar)) return fail(`${field.label}: يجب أن يبدأ الرابط بـ https://`);
      if (field.type === 'toggle') v.ar = v.en = v.ar === '1' ? '1' : '0';
      clean[key] = v;
    }
    await adminDb().collection(COL.config).doc('content').set({ values: clean, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await recordAudit(u, { action: 'update', entityType: 'config', entityId: 'content', title: `محتوى الموقع (${Object.keys(clean).length} حقل)` });
    updateTag(SITE_TAG);
    return ok(undefined);
  });
}
