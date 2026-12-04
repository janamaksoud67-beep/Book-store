/** Endless ribbon of store & category names between ablaq stone bands (pure CSS, pauses on hover). */
export function Marquee({ words }: { words: string[] }) {
  if (!words.length) return null;
  const row = Array.from({ length: Math.max(2, Math.ceil(16 / words.length)) }, () => words).flat();
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee-track">{[...row, ...row].map((w, i) => <span key={i}>{w}</span>)}</div>
    </div>
  );
}
