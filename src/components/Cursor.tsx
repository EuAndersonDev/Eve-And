import { useEffect, useRef } from 'react';
import { gsap, isFinePointer } from '../lib/motion';

/** Cursor dourado só em desktop (ponteiro fino). Cresce sobre [data-cursor]. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFinePointer() || !dot.current || !ring.current) return;
    document.documentElement.style.cursor = 'none';
    const xd = gsap.quickTo(dot.current, 'x', { duration: 0.12 });
    const yd = gsap.quickTo(dot.current, 'y', { duration: 0.12 });
    const xr = gsap.quickTo(ring.current, 'x', { duration: 0.5, ease: 'power3' });
    const yr = gsap.quickTo(ring.current, 'y', { duration: 0.5, ease: 'power3' });
    const label = ring.current.querySelector('span')!;
    const move = (e: PointerEvent) => {
      xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY);
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor]');
      const txt = t?.dataset.cursor ?? '';
      label.textContent = txt;
      gsap.to(ring.current, { scale: t ? (txt ? 2.6 : 1.8) : 1, duration: 0.4, ease: 'power3' });
    };
    window.addEventListener('pointermove', move);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.style.cursor = '';
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[90] hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <div ref={dot} className="absolute -left-[3px] -top-[3px] h-1.5 w-1.5 rounded-full bg-gold" />
      <div ref={ring} className="absolute -left-5 -top-5 grid h-10 w-10 place-items-center rounded-full border border-gold/50 mix-blend-difference">
        <span className="stamp scale-[0.38] whitespace-nowrap text-cream" />
      </div>
    </div>
  );
}
