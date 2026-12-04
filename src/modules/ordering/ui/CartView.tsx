'use client';
import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { MapPin, Minus, Plus, ShoppingCart, Trash2, Send, MessageCircle, CheckCircle2 } from 'lucide-react';
import { Img } from '@/shared/ui/Img';
import { Empty } from '@/shared/ui/Empty';
import { useToast } from '@/shared/ui/Toast';
import { t, type Lang } from '@/shared/i18n/dict';
import { usd, mapsUrl } from '@/shared/lib/text';
import { deliveryFeeFor, storeStatus, type PublicStore } from '@/modules/catalog';
import { placeOrderAction } from '../server/actions';
import { clearCart, setQty, useCart } from './cart-store';
import { saveProfile, useProfile } from './profile-store';
import { rememberOrder } from './my-orders-store';
import { STATUS } from '../domain/types';

export function CartView({ stores, lang }: { stores: PublicStore[]; lang: Lang }) {
  const d = t(lang);
  const toast = useToast();
  const lines = useCart();
  const profile = useProfile();
  const [form, setForm] = useState({ name: '', phone: '', area: '', note: '' });
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [pending, start] = useTransition();
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState('');

  // prefill from the saved profile once it is read from localStorage
  const [seenProfile, setSeenProfile] = useState(profile);
  if (seenProfile !== profile) {
    setSeenProfile(profile);
    setForm(f => ({ ...f, name: f.name || profile.name, phone: f.phone || profile.phone, area: f.area || profile.area }));
  }

  const store = useMemo(() => stores.find(s => s.id === lines[0]?.storeId) ?? null, [stores, lines]);
  const status = store ? storeStatus(store) : null;
  const subtotal = lines.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0);
  const pendingCount = lines.filter(l => l.price == null).reduce((s, l) => s + l.qty, 0);
  const fee = store && lines.length ? deliveryFeeFor(store, form.area) : 0;

  if (success) {
    return (
      <div className="card card-pad stack fade-in" style={{ marginTop: 16, textAlign: 'center', justifyItems: 'center' }}>
        <CheckCircle2 aria-hidden style={{ width: 56, height: 56, color: 'var(--ok)' }} />
        <h2>{success}</h2>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link href="/orders" className="btn">{d.myOrders}</Link>
          <Link href="/" className="btn btn--ghost">{d.browseStores}</Link>
        </div>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <Empty icon={<ShoppingCart aria-hidden />} title={d.emptyCart}>
        <p>{d.emptyCartSub}</p>
        <Link href="/" className="btn">{d.browseStores}</Link>
      </Empty>
    );
  }

  const locate = () => {
    if (!navigator.geolocation) return toast(d.locFail, 'error');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      p => { setLoc({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }); setLocating(false); toast(d.locOk); },
      () => { setLocating(false); toast(d.locFail, 'error'); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const submit = (channel: 'app' | 'wa', hp: string) => {
    if (!store) return;
    setError('');
    // Open the WhatsApp tab synchronously (popup blockers), then point it at the message.
    const waTab = channel === 'wa' ? window.open('about:blank', '_blank') : null;
    start(async () => {
      const res = await placeOrderAction({ storeId: store.id, channel, items: lines.map(l => ({ id: l.id, qty: l.qty })), name: form.name, phone: form.phone, area: form.area, note: form.note, location: loc, website: hp }, lang);
      if (!res.ok) { waTab?.close(); setError(res.error); toast(res.error, 'error'); return; }
      const o = res.data;
      rememberOrder({ id: o.id, storeName: o.storeName, total: o.total, createdAtMs: o.createdAtMs, status: STATUS.new, items: o.items });
      saveProfile({ name: form.name, phone: form.phone, area: form.area });
      clearCart();
      if (waTab && o.whatsappUrl) waTab.location.href = o.whatsappUrl;
      setSuccess(channel === 'wa' ? d.okWa : d.okApp(o.shortId));
    });
  };

  return (
    <div className="cart-layout">
      <section className="stack">
        <div className="list-group">
          {lines.map(l => (
            <div className="cart-line" key={l.id}>
              <div className="thumb">{l.image ? <Img src={l.image} alt="" sizes="72px" /> : l.title.slice(0, 2)}</div>
              <div className="stack" style={{ gap: 6 }}>
                <Link href={`/products/${l.id}`}><h3>{l.title}</h3></Link>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="price num">{l.price == null ? d.ask : usd(l.price * l.qty)}</span>
                  <div className="row" style={{ gap: 6 }}>
                    <div className="qty sm">
                      <button type="button" aria-label="-" onClick={() => setQty(l.id, l.qty - 1)}><Minus /></button>
                      <output>{l.qty}</output>
                      <button type="button" aria-label="+" onClick={() => setQty(l.id, l.qty + 1)}><Plus /></button>
                    </div>
                    <button type="button" className="icon-btn icon-btn--plain" aria-label={d.remove} onClick={() => setQty(l.id, 0)}><Trash2 /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        {store && (
          <p className="muted" style={{ fontSize: 14 }}>
            {d.store}: <Link href={`/stores/${store.id}`} style={{ color: 'var(--primary)', fontWeight: 600 }}>{store.name}</Link>
          </p>
        )}
      </section>

      <form
        className="card card-pad stack summary"
        onSubmit={e => {
          e.preventDefault();
          const ch = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'wa' ? 'wa' : 'app';
          submit(ch, String(new FormData(e.currentTarget).get('website') ?? ''));
        }}
      >
        <div>
          <div className="sum-row"><span>{d.subtotal}</span><span className="num">{usd(subtotal)}</span></div>
          <div className="sum-row"><span>{d.delivery}</span><span className="num">{usd(fee)}</span></div>
          <div className="sum-row total"><span>{d.total}</span><span className="num">{usd(subtotal + fee)}</span></div>
          {pendingCount > 0 && <p className="hint">{d.pending(pendingCount)}</p>}
        </div>
        <h2 style={{ fontSize: 18 }}>{d.checkout}</h2>
        <div className="field"><label htmlFor="o-name">{d.name}</label><input id="o-name" required minLength={2} autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div className="field"><label htmlFor="o-phone">{d.phone}</label><input id="o-phone" required type="tel" inputMode="tel" dir="ltr" autoComplete="tel" pattern="[+0-9\s()-]{6,20}" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="field">
          <label htmlFor="o-area">{d.address}</label>
          <input id="o-area" required={!loc} autoComplete="street-address" list="zones" value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} />
          <datalist id="zones">{store?.deliveryZones.map(z => <option key={z.area} value={z.area} />)}</datalist>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={locate} disabled={locating} style={{ justifySelf: 'start' }}>
          <MapPin aria-hidden /> {locating ? d.locating : loc ? d.locOk : d.locate}
        </button>
        {loc && <a className="hint" href={mapsUrl(loc)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>{mapsUrl(loc)}</a>}
        <div className="field"><label htmlFor="o-note">{d.note}</label><textarea id="o-note" maxLength={500} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hp-field" />
        {status && !status.canOrder && <p className="pill pill--bad">{d.storeNotOpen}</p>}
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn--lg btn--block" value="app" disabled={pending || !status?.canOrder}><Send aria-hidden /> {pending ? d.sending : d.sendApp}</button>
        <button className="btn btn--wa btn--block" value="wa" disabled={pending || !status?.canOrder}><MessageCircle aria-hidden /> {d.sendWa}</button>
      </form>
    </div>
  );
}
