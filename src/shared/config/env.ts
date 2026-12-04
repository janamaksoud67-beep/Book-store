import 'server-only';
import { z } from 'zod';

const schema = z.object({
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.string().email(),
  FIREBASE_PRIVATE_KEY: z.string().min(20),
  FIREBASE_STORAGE_BUCKET: z.string().optional().default(''),
  NEXT_PUBLIC_FIREBASE_API_KEY: z.string().min(10),
  ADMIN_UIDS: z.string().default(''),
  DELETE_PIN: z.string().default(''),
  UPSTASH_REDIS_REST_URL: z.string().optional().default(''),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(''),
});

let cached: z.infer<typeof schema> | null = null;

/** Validated server environment. Throws a readable error on the first server access if misconfigured. */
export function serverEnv() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map(i => i.path.join('.')).join(', ');
    throw new Error(`Missing/invalid server environment variables: ${missing}. See .env.example`);
  }
  cached = parsed.data;
  return cached;
}

export const adminUids = () => serverEnv().ADMIN_UIDS.split(',').map(s => s.trim()).filter(Boolean);
