# Fayhaa — متاجر طرابلس

Marketplace for Tripoli stores: customers browse stores and order directly (in the app or on WhatsApp); store staff manage orders, products and stores in `/admin`.

Next.js 16 (App Router) · React 19 · Auth.js v5 · Firebase (Firestore + Admin SDK) · deployed on Vercel.
The old static site lives in `legacy/` and uses the same Firestore collections.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:3000
```

`.env.local` needs at least:

| Variable | Where it comes from |
|---|---|
| `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Firebase console → Project settings → Service accounts → Generate new private key. Paste the key in double quotes with `\n` sequences. Never commit the JSON file. |
| `AUTH_SECRET` | `npx auth secret` |
| `DELETE_PIN` | Any PIN; required for destructive admin actions. |
| `ADMIN_UIDS` | Firebase Auth UIDs with full admin rights (comma-separated). |
| `FIREBASE_STORAGE_BUCKET` | Only if Cloud Storage is enabled. Without it, images are stored compressed in Firestore. |
| `UPSTASH_REDIS_REST_URL/TOKEN` | Optional, for rate limiting across server instances. |

Checks: `npm run typecheck`, `npm run lint`, `npm run build`.

## Deploy on Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, no build settings to change).
2. Add every variable from `.env.example` under **Settings → Environment Variables** (Production and Preview). Set `NEXT_PUBLIC_SITE_URL` to the real domain.
3. Deploy. Then point the domain at Vercel and turn the old Netlify site off.
4. After the old site is off, deploy the Firebase rules (they block the old site's direct browser access on purpose):
   ```bash
   npx firebase-tools deploy --only firestore:rules --project fayhaa-c5ff9
   ```
   The app needs no composite index: every query uses Firestore's automatic single-field indexes, so it runs
   on the free Spark plan as-is. `firestore.indexes.json` lists one optional index (orders by store and date) that
   would let the store-scoped order queries move back into Firestore if order volume grows; `storage.rules` only
   matters if Storage is enabled later.

## Free plan notes

Everything runs on Firebase's free Spark plan and Vercel's Hobby plan: no Cloud Storage, no composite indexes,
no paid services. Pages are cached on the server, so the large image data in Firestore is read rarely.

## Moving images out of Firestore (optional, needs the Blaze plan)

Most of the product data (~20 MB) is base64 images inside the documents, which makes every cold read slow.
Once Cloud Storage is enabled in the Firebase console (Build → Storage; needs the Blaze plan):

```bash
npm run migrate:images              # dry run: reports what would change
npm run migrate:images -- --apply   # uploads to Storage and replaces the base64 with URLs
```

The script backs up the original values to `.migration-backup/` (git-ignored), is safe to re-run, and skips any document edited while it runs. Both the new app and the old site display URL images, so it can run before the switch.

## Code layout

```
src/app/            routes: (shop) storefront, admin/, api/, login
src/modules/        one folder per business module, each with a public API:
  catalog/          stores, products, global catalogue, Excel import/export
  ordering/         cart checkout, order status flow, live board, history
  identity/         Auth.js config, roles, guards
  site/             header/footer, themes, editable site content
  backoffice/       admin shell (sidebar, tabs, navigation)
  inbox/  audit/    contact messages, audit log
src/shared/         Firebase clients, UI primitives, i18n, utilities
```

Modules are imported only through their entry files (`index.ts`, `client.ts`, `server.ts`, `actions.ts`); ESLint enforces this.

Site text (About, Contact, home, footer) is edited in **/admin/content**; colour themes and the monthly schedule in **/admin/settings**.

Other scripts: `npm run icons` regenerates `public/icons` from the logo mark.
