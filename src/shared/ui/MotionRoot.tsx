'use client';
import { useEffect } from 'react';

/**
 * One delegated listener drives every pointer effect (no per-card hydration):
 *  - [data-tilt]     3D tilt + moving glare (sets --rx/--ry/--gx/--gy)
 *  - [data-parallax] layered parallax (sets --mx/--my in -1…1); on phones it follows device tilt
 *  - [data-drag]     drag & throw with a springy return (mouse/pen; touch keeps scrolling)
 *  - [data-magnetic] buttons lean toward the pointer
 * Disabled for reduced-motion users and touch-only pointers (tilt).
 */
const REVEAL = '.section-head, .stores-grid > *, .cat-grid > *, .why-grid > *, .rail, .stats-band, .products > *, .feature, .stat, .about-hero, .prose, .contact-grid > *, .marquee, .store-hero, .pdp-info';

/** Reveals blocks as they scroll into view (CSS hides them while html[data-rv] is set). */
function useReveal() {
  useEffect(() => {
    (window as unknown as { __rv: boolean }).__rv = true;
    if (!document.documentElement.hasAttribute('data-rv')) return;
    const seen = new WeakSet<Element>();
    // Web Animations only: no class/style mutation, so React hydration (incl. late Suspense boundaries) never sees a mismatch.
    const ease = 'cubic-bezier(.16, 1, .3, 1)';
    const io = new IntersectionObserver(entries => {
      let k = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        const delay = Math.min(k++, 6) * 90;
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay, easing: ease, fill: 'forwards' });
        el.animate([{ translate: `0 ${innerWidth < 900 ? 18 : 28}px` }, { translate: '0 0' }], { duration: 1000, delay, easing: ease, fill: 'backwards' });
        io.unobserve(el);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    const scan = () => document.querySelectorAll(REVEAL).forEach(el => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
    scan();
    let queued = 0;
    const mo = new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan(); }); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); cancelAnimationFrame(queued); };
  }, []);
}

export function MotionRoot() {
  useReveal();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    let tilted: HTMLElement | null = null;
    let raf = 0;
    let last: PointerEvent | null = null;
    let magnet: HTMLElement | null = null;

    // Drag & throw for [data-drag] (mouse/pen): follows the pointer, springs back on release.
    let dragEl: HTMLElement | null = null;
    let dragStart = { x: 0, y: 0 };
    let dragMoved = false;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-drag]');
      if (!el) return;
      dragEl = el; dragStart = { x: e.clientX, y: e.clientY }; dragMoved = false;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-dragging');
      e.preventDefault();
    };
    const onDragMove = (e: PointerEvent) => {
      if (!dragEl) return;
      const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 5) dragMoved = true;
      dragEl.style.translate = `${dx}px ${dy}px`;
    };
    const onUp = () => {
      const el = dragEl; if (!el) return;
      dragEl = null;
      el.classList.remove('is-dragging');
      const from = { translate: el.style.translate || '0px 0px' };
      el.style.translate = '';
      el.animate([from, { translate: '0px 0px' }], { duration: 700, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      if (dragMoved) {
        const block = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); };
        el.addEventListener('click', block, { capture: true, once: true });
        setTimeout(() => el.removeEventListener('click', block, { capture: true }), 50);
      }
    };

    const resetTilt = (el: HTMLElement) => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el.classList.remove('is-tilting'); };
    const frame = () => {
      raf = 0;
      const e = last; if (!e) return;
      const t = (e.target as Element | null)?.closest?.<HTMLElement>('[data-tilt]') ?? null;
      if (tilted && tilted !== t) resetTilt(tilted);
      tilted = t;
      if (t) {
        const r = t.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        const max = Number(t.dataset.tilt) || 8;
        t.classList.add('is-tilting');
        t.style.setProperty('--ry', `${((x - 0.5) * max * 2).toFixed(2)}deg`);
        t.style.setProperty('--rx', `${((0.5 - y) * max * 2).toFixed(2)}deg`);
        t.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
        t.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      }
      const mag = (e.target as Element | null)?.closest?.<HTMLElement>('[data-magnetic]') ?? null;
      if (magnet && magnet !== mag) { magnet.style.translate = ''; magnet = null; }
      if (mag) {
        const r = mag.getBoundingClientRect();
        mag.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px`;
        magnet = mag;
      }
      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach(p => {
        const r = p.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        p.style.setProperty('--mx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
        p.style.setProperty('--my', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      });
    };
    const onMove = (e: PointerEvent) => { last = e; if (!raf) raf = requestAnimationFrame(frame); };
    const onLeave = () => { if (tilted) resetTilt(tilted); tilted = null; };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const mx = Math.max(-1, Math.min(1, e.gamma / 30)), my = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach(p => { p.style.setProperty('--mx', mx.toFixed(3)); p.style.setProperty('--my', my.toFixed(3)); });
    };

    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onDragMove, { passive: true });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    if (fine) {
      document.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
    } else {
      addEventListener('deviceorientation', onOrient, { passive: true });
    }
    document.documentElement.classList.add('motion-ok');
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onDragMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      removeEventListener('deviceorientation', onOrient);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}

/** Flies a product thumbnail from the tapped button into the visible cart icon, then bumps the icon. */
export function flyToCart(from: Element, image?: string) {
  if (typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = [...document.querySelectorAll<HTMLElement>('[data-cart-target]')].find(el => el.offsetParent !== null);
  if (!target) return;
  const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dot = document.createElement('div');
  dot.className = 'fly-dot';
  if (image) dot.style.backgroundImage = `url("${image.replace(/"/g, '%22')}")`;
  const size = 44;
  dot.style.left = `${a.left + a.width / 2 - size / 2}px`;
  dot.style.top = `${a.top + a.height / 2 - size / 2}px`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const lift = Math.min(-80, dy * 0.4 - 90);
  const anim = dot.animate([
    { transform: 'translate(0,0) scale(.6) rotate(0deg)', opacity: 0 },
    { transform: 'translate(0,-12px) scale(1.15) rotate(-8deg)', opacity: 1, offset: 0.15 },
    { transform: `translate(${dx * 0.5}px, ${lift}px) scale(.95) rotate(10deg)`, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) scale(.25) rotate(20deg)`, opacity: 0.6 },
  ], { duration: 720, easing: 'cubic-bezier(.45,.05,.35,1)' });
  anim.onfinish = () => {
    dot.remove();
    target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28) rotate(-8deg)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  };
}
