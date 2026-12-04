import 'server-only';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { getDownloadURL } from 'firebase-admin/storage';
import { adminBucket } from '@/shared/firebase/admin';
import { ActionError } from './result';

const MAX_INPUT = 4 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/heic', 'image/heif']);

/**
 * Normalises an uploaded image (auto-rotate, resize, WebP) and stores it in Cloud Storage.
 * Without a bucket it falls back to a compact WebP data URL (still served via /api/img).
 */
export async function storeImage(file: File, folder: 'products' | 'stores' | 'global', maxSide = 1200) {
  if (!(file instanceof File) || file.size === 0) throw new ActionError('لم يتم اختيار صورة.');
  if (file.size > MAX_INPUT) throw new ActionError('حجم الصورة كبير جداً (الحد 4MB).');
  if (file.type && !ALLOWED.has(file.type)) throw new ActionError('صيغة الصورة غير مدعومة.');

  const input = Buffer.from(await file.arrayBuffer());
  let pipeline;
  try {
    pipeline = sharp(input, { failOn: 'error' }).rotate().resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true });
  } catch {
    throw new ActionError('تعذّرت قراءة الصورة.');
  }
  const inline = async () => {
    const small = await pipeline.clone().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 68 }).toBuffer();
    return `data:image/webp;base64,${small.toString('base64')}`;
  };
  const bucket = adminBucket();
  if (!bucket) return inline();
  try {
    const out = await pipeline.clone().webp({ quality: 78 }).toBuffer();
    const obj = bucket.file(`${folder}/${new Date().getFullYear()}/${randomUUID()}.webp`);
    await obj.save(out, { contentType: 'image/webp', resumable: false, metadata: { cacheControl: 'public, max-age=31536000, immutable' } });
    return await getDownloadURL(obj);
  } catch (e) {
    // Storage not enabled / bucket misconfigured: keep the admin working with the compact inline image.
    console.error('[images] Cloud Storage upload failed, storing inline instead:', (e as Error).message);
    return inline();
  }
}
