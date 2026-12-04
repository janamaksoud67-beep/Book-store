import 'server-only';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { headers } from 'next/headers';
import { serverEnv } from '@/shared/config/env';

type Window = `${number} s` | `${number} m` | `${number} h`;
const limiters = new Map<string, Ratelimit>();
const memory = new Map<string, number[]>();

function upstash(name: string, limit: number, window: Window) {
  const env = serverEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return null;
  const key = `${name}:${limit}:${window}`;
  let l = limiters.get(key);
  if (!l) {
    l = new Ratelimit({
      redis: new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN }),
      limiter: Ratelimit.slidingWindow(limit, window),
      prefix: `fayhaa:${name}`,
    });
    limiters.set(key, l);
  }
  return l;
}

const windowMs = (w: Window) => {
  const [n, u] = w.split(' ');
  return Number(n) * (u === 's' ? 1e3 : u === 'm' ? 6e4 : 36e5);
};

/** Distributed (Upstash) when configured, otherwise best-effort per-instance memory window. */
export async function rateLimit(name: string, id: string, limit: number, window: Window) {
  const l = upstash(name, limit, window);
  if (l) return (await l.limit(id)).success;
  const key = `${name}:${id}`, now = Date.now(), from = now - windowMs(window);
  const hits = (memory.get(key) || []).filter(t => t > from);
  hits.push(now);
  memory.set(key, hits);
  if (memory.size > 5000) memory.clear();
  return hits.length <= limit;
}

export async function clientIp() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
}
