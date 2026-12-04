import { CountUp } from '@/shared/ui/CountUp';

/** Bold brand band with numbers that count up when scrolled into view. */
export function StatsBand({ items }: { items: { value: number; suffix?: string; label: string }[] }) {
  return (
    <section className="stats-band">
      {items.map(it => (
        <div key={it.label} className="sb-item">
          <b><CountUp to={it.value} />{it.suffix}</b>
          <span>{it.label}</span>
        </div>
      ))}
    </section>
  );
}
