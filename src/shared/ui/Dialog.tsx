'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** Native <dialog>: bottom sheet on mobile, centred modal on desktop. Focus trap + Esc for free. */
export function Dialog({ open, onClose, title, children, label = 'إغلاق' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={e => { if (e.target === ref.current) onClose(); }} aria-label={title}>
      {open && (
        <div className="dialog-panel">
          <div className="dialog-head">
            <h2>{title}</h2>
            <button type="button" className="icon-btn icon-btn--plain" onClick={onClose} aria-label={label}><X /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
