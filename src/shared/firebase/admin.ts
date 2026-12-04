import 'server-only';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { serverEnv } from '@/shared/config/env';

/* Cached on globalThis: route handlers, server components and HMR can each load this module separately,
   but firebase-admin keeps one Firestore per app and rejects a second settings() call. */
const g = globalThis as typeof globalThis & { __fyAdmin?: { app?: App; db?: Firestore } };
const cache = (g.__fyAdmin ??= {});

function adminApp(): App {
  if (cache.app) return cache.app;
  const existing = getApps()[0];
  if (existing) return (cache.app = existing);
  const env = serverEnv();
  cache.app = initializeApp({
    credential: cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    }),
    storageBucket: env.FIREBASE_STORAGE_BUCKET || undefined,
  });
  return cache.app;
}

export function adminDb(): Firestore {
  if (cache.db) return cache.db;
  const a = adminApp();
  const db = getFirestore(a);
  try {
    db.settings({ ignoreUndefinedProperties: true, preferRest: true });
  } catch {
    // settings() already applied by another module instance (same settings) — safe to reuse.
  }
  return (cache.db = db);
}

export const adminAuth = () => getAuth(adminApp());

/** Returns the bucket, or null when Cloud Storage is not configured. */
export function adminBucket() {
  if (!serverEnv().FIREBASE_STORAGE_BUCKET) return null;
  return getStorage(adminApp()).bucket();
}
