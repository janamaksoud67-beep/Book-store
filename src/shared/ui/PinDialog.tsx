'use client';
import { useState } from 'react';
import { Dialog } from './Dialog';

/** Asks for the delete PIN; the PIN is verified on the server by the action itself. */
export function PinDialog({ open, title, description, busy, error, onCancel, onConfirm }: {
  open: boolean; title: string; description: string; busy?: boolean; error?: string; onCancel: () => void; onConfirm: (pin: string) => void;
}) {
  const [pin, setPin] = useState('');
  return (
    <Dialog open={open} onClose={() => { setPin(''); onCancel(); }} title={title}>
      <form className="stack" onSubmit={e => { e.preventDefault(); onConfirm(pin); }}>
        <p className="muted">{description}</p>
        <div className="field">
          <label htmlFor="pin">كلمة سر الحذف</label>
          <input id="pin" type="password" autoComplete="off" inputMode="numeric" dir="ltr" required value={pin} onChange={e => setPin(e.target.value)} autoFocus />
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button className="btn btn--danger" disabled={busy || !pin}>{busy ? 'جارٍ التنفيذ…' : 'تأكيد'}</button>
          <button type="button" className="btn btn--ghost" onClick={() => { setPin(''); onCancel(); }}>إلغاء</button>
        </div>
      </form>
    </Dialog>
  );
}
