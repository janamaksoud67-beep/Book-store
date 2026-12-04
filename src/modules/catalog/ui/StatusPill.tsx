import { t, type Lang } from '@/shared/i18n/dict';
import type { StatusKind } from '../domain/store-status';

const CLS: Record<StatusKind, string> = { open: 'pill--ok', soon: 'pill--warn', closed: 'pill--bad', unpaid: 'pill--bad' };

export function StatusPill({ kind, lang }: { kind: StatusKind; lang: Lang }) {
  const d = t(lang);
  const label = { open: d.stOpen, soon: d.stSoon, closed: d.stClosed, unpaid: d.stUnpaid }[kind];
  return <span className={`pill ${CLS[kind]}`}><span className="pill-dot" aria-hidden />{label}</span>;
}
