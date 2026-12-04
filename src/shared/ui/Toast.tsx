'use client';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CircleCheck, CircleAlert } from 'lucide-react';

type Toast = { id: number; msg: string; kind: 'ok' | 'error' };
const Ctx = createContext<(msg: string, kind?: 'ok' | 'error') => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setItems(x => [...x.slice(-2), { id, msg, kind }]);
    setTimeout(() => setItems(x => x.filter(t => t.id !== id)), kind === 'error' ? 4500 : 2800);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className={`toast ${t.kind === 'error' ? 'toast--error' : ''}`}>
            {t.kind === 'error' ? <CircleAlert aria-hidden /> : <CircleCheck aria-hidden />}
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
