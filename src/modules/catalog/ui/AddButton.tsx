'use client';
import { ShoppingBag, Check } from 'lucide-react';
import { useState } from 'react';
import { addToCart, type CartLine } from '@/modules/ordering/client';
import { useToast } from '@/shared/ui/Toast';
import { flyToCart } from '@/shared/ui/MotionRoot';
import { t, type Lang } from '@/shared/i18n/dict';

export function useAddToCart(lang: Lang) {
  const toast = useToast();
  const d = t(lang);
  return (item: Omit<CartLine, 'qty'>, qty = 1) => {
    let r = addToCart(item, qty);
    if (r === 'other-store') {
      if (!confirm(d.diffStore)) return false;
      r = addToCart(item, qty, true);
    }
    navigator.vibrate?.(12);
    toast(d.added(item.title));
    return true;
  };
}

export function AddButton({ item, disabled, lang }: { item: Omit<CartLine, 'qty'>; disabled?: boolean; lang: Lang }) {
  const add = useAddToCart(lang);
  const [done, setDone] = useState(false);
  return (
    <button
      type="button" className="add-btn add" disabled={disabled} aria-label={`${t(lang).add}: ${item.title}`}
      data-done={done || undefined}
      onClick={e => { const el = e.currentTarget; if (add(item)) { flyToCart(el, item.image); setDone(true); setTimeout(() => setDone(false), 1200); } }}
    >
      {done ? <Check aria-hidden /> : <ShoppingBag aria-hidden />}
    </button>
  );
}
