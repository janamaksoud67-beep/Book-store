import Link from 'next/link';

export function LogoMark() {
  return (
    <span className="logo-mark" aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5h16v1a3 3 0 0 1-5.33 1.9A3 3 0 0 1 12 13.5a3 3 0 0 1-2.67-1.1A3 3 0 0 1 4 10.5z" /><path d="M5.5 13.5V20h13v-6.5" /><path d="M10 20v-4h4v4" />
      </svg>
    </span>
  );
}

export function Logo({ sub, href = '/' }: { sub?: string; href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="فيحاء — الرئيسية">
      <LogoMark />
      <span>
        <span className="logo-text">فيحاء</span>
        {sub && <span className="logo-sub">{sub}</span>}
      </span>
    </Link>
  );
}
