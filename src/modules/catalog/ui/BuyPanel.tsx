'use client';
import { flyToCart } from '@/shared/ui/MotionRoot';
import { useState } from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { t, type Lang } from '@/shared/i18n/dict';
import { useAddToCart } from './AddButton';
import type { PublicProduct } from '../domain/types';

export function BuyPanel({ p, lang, canOrder, reason }: { p: PublicProduct; lang: Lang; canOrder: boolean; reason?: string }) {
  const d = t(lang);
  const [qty, setQty] = useState(1);
  const add = useAddToCart(lang);
  const router = useRouter();
  const canBuy = p.available && canOrder;
  return (
    <div className="stack">
      {!canBuy && <p className="pill pill--bad" style={{ justifySelf: 'start' }}>{!p.available ? d.out : reason || d.storeNotOpen}</p>}
      <div className="buy-bar">
        <div className="qty" aria-label={d.qty}>
          <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="-"><Minus /></button>
          <output aria-live="polite">{qty}</output>
          <button type="button" onClick={() => setQty(q => Math.min(99, q + 1))} aria-label="+"><Plus /></button>
        </div>
        <button
          type="button" className="btn btn--lg" disabled={!canBuy}
          onClick={e => { const el = e.currentTarget; if (add({ id: p.id, storeId: p.storeId, title: p.title, price: p.price, image: p.images[0] ?? '' }, qty)) { flyToCart(el, p.images[0]); router.prefetch('/cart'); } }}
        >
          <ShoppingBag aria-hidden /> {d.addToCart}
        </button>
      </div>
    </div>
  );
}
