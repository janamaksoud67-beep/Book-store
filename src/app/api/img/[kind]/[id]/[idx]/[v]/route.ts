import { adminDb } from '@/shared/firebase/admin';
import { COL } from '@/shared/firebase/collections';

/**
 * Streams legacy base64 images stored inside Firestore documents as real image responses.
 * The URL contains the doc's update version, so responses are immutable and CDN-cached:
 * Firestore is hit once per image version instead of once per visitor.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ kind: string; id: string; idx: string; v: string }> }) {
  const { kind, id, idx } = await ctx.params;
  const col = kind === 'p' ? COL.products : kind === 's' ? COL.stores : kind === 'g' ? COL.global : null;
  const i = Number(idx);
  if (!col || !/^[\w-]{1,120}$/.test(id) || !Number.isInteger(i) || i < 0 || i > 20) return new Response('Not found', { status: 404 });

  const doc = await adminDb().collection(col).doc(id).get();
  if (!doc.exists) return new Response('Not found', { status: 404 });
  const src: unknown = kind === 'p' ? (doc.get('images') ?? [])[i] : i === 0 ? doc.get('image') : undefined;
  if (typeof src !== 'string') return new Response('Not found', { status: 404 });
  if (/^https:\/\//.test(src)) return Response.redirect(src, 308);

  const m = /^data:(image\/(?:jpeg|png|webp|gif|avif));base64,(.+)$/s.exec(src);
  if (!m) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(m[2], 'base64'), {
    headers: {
      'Content-Type': m[1],
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
