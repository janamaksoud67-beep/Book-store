#!/usr/bin/env node
/**
 * Moves base64 images out of Firestore into Cloud Storage and keeps only the download URL in the doc.
 *
 * Why: ~20 MB of the products collection is base64 image text, so every cold read downloads it all.
 * Both the new app and the legacy site render image fields as <img src>, so URLs work in both.
 *
 *   node --env-file=.env.local scripts/migrate-images.mjs            # dry run: report only, changes nothing
 *   node --env-file=.env.local scripts/migrate-images.mjs --apply    # upload + update docs
 *   options: --only=products|stores|global   --limit=N (docs per collection)
 *
 * Safety:
 *  - Original field values are written to .migration-backup/<collection>-<timestamp>.json before any update.
 *  - Object paths are deterministic (migrated/<col>/<docId>-<i>.webp), so re-running is idempotent.
 *  - Each update is conditional on the doc's lastUpdateTime: a doc edited meanwhile is skipped, not overwritten.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage, getDownloadURL } from 'firebase-admin/storage';

const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const APPLY = !!args.apply;
const LIMIT = args.limit ? Number(args.limit) : Infinity;

const need = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'FIREBASE_STORAGE_BUCKET'];
const missing = need.filter(k => !process.env[k]);
if (missing.length) { console.error('Missing env:', missing.join(', '), '\nRun with: node --env-file=.env.local scripts/migrate-images.mjs'); process.exit(1); }

const app = initializeApp({
  credential: cert({ projectId: process.env.FIREBASE_PROJECT_ID, clientEmail: process.env.FIREBASE_CLIENT_EMAIL, privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') }),
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
});
const db = getFirestore(app);
const bucket = getStorage(app).bucket();

/** collection → how its images are stored */
const TARGETS = {
  products: { col: 'bs_books', field: 'images', array: true, maxSide: 1200 },
  stores: { col: 'bs_stores', field: 'image', array: false, maxSide: 1600 },
  global: { col: 'bs_global_catalog', field: 'image', array: false, maxSide: 1200 },
};

const isData = v => typeof v === 'string' && v.startsWith('data:image');
const mb = n => (n / 1e6).toFixed(2) + ' MB';

async function upload(dataUrl, objectPath, maxSide) {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const input = Buffer.from(b64, 'base64');
  const out = await sharp(input, { failOn: 'none' }).rotate()
    .resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 }).toBuffer();
  const file = bucket.file(objectPath);
  const [exists] = await file.exists();
  if (!exists) await file.save(out, { contentType: 'image/webp', resumable: false, metadata: { cacheControl: 'public, max-age=31536000, immutable' } });
  return getDownloadURL(file);
}

async function run(name, t) {
  const snap = await db.collection(t.col).get();
  const docs = snap.docs.filter(d => {
    const v = d.get(t.field);
    return t.array ? Array.isArray(v) && v.some(isData) : isData(v);
  }).slice(0, LIMIT);
  const bytes = docs.reduce((a, d) => { const v = d.get(t.field); return a + (t.array ? v.filter(isData) : [v]).reduce((s, x) => s + x.length, 0); }, 0);
  console.log(`\n[${name}] ${t.col}: ${snap.size} docs, ${docs.length} with base64 images (${mb(bytes)})`);
  if (!APPLY || !docs.length) return { name, docs: docs.length, bytes, done: 0, skipped: 0, failed: 0 };

  fs.mkdirSync('.migration-backup', { recursive: true });
  const backupFile = path.join('.migration-backup', `${name}-${Date.now()}.json`);
  fs.writeFileSync(backupFile, JSON.stringify(docs.map(d => ({ id: d.id, [t.field]: d.get(t.field) }))));
  console.log(`  backup → ${backupFile}`);

  let done = 0, skipped = 0, failed = 0;
  for (const d of docs) {
    try {
      const v = d.get(t.field);
      let next;
      if (t.array) {
        next = [];
        for (const [i, src] of v.entries()) next.push(isData(src) ? await upload(src, `migrated/${name}/${d.id}-${i}.webp`, t.maxSide) : src);
      } else {
        next = await upload(v, `migrated/${name}/${d.id}-0.webp`, t.maxSide);
      }
      await d.ref.update({ [t.field]: next }, { lastUpdateTime: d.updateTime });
      done++;
      process.stdout.write(`  ${done}/${docs.length}\r`);
    } catch (e) {
      const msg = String(e?.message ?? e);
      if (/FAILED_PRECONDITION|precondition/i.test(msg)) { skipped++; console.log(`  skipped ${d.id} (edited during migration — run again)`); }
      else { failed++; console.log(`  FAILED ${d.id}: ${msg.split('\n')[0]}`); }
    }
  }
  console.log(`  done ${done}, skipped ${skipped}, failed ${failed}`);
  return { name, docs: docs.length, bytes, done, skipped, failed };
}

const [bucketOk] = await bucket.exists().catch(() => [false]);
if (!bucketOk) {
  console.error(`Bucket "${bucket.name}" not found or not accessible — enable Storage in the Firebase console (Build → Storage).`);
  if (APPLY) process.exit(1);
}
console.log(APPLY ? 'APPLY mode — docs will be updated.' : 'DRY RUN — nothing will be changed. Add --apply to migrate.');

const names = args.only ? [args.only] : Object.keys(TARGETS);
const results = [];
for (const n of names) {
  if (!TARGETS[n]) { console.error('Unknown --only value:', n); process.exit(1); }
  results.push(await run(n, TARGETS[n]));
}
console.log('\nSummary:', results.map(r => `${r.name}: ${r.docs} docs / ${mb(r.bytes)}${APPLY ? ` → ${r.done} migrated, ${r.skipped} skipped, ${r.failed} failed` : ''}`).join(' | '));
if (APPLY) console.log('Cached pages refresh on their own within the revalidate window; a redeploy refreshes them immediately.');
process.exit(results.some(r => r.failed) ? 1 : 0);
