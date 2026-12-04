import { useEffect, useRef, type ReactNode } from 'react';
import { gsap, isFinePointer } from '../lib/motion';

/** Wrapper magnético: o filho é atraído pelo ponteiro dentro de um raio. */
export default function Magnetic({ children, strength = 0.4, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !isFinePointer()) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.35)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.35)' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const near = Math.hypot(dx, dy) < r.width * 1.4;
      xTo(near ? dx * strength : 0);
      yTo(near ? dy * strength : 0);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [strength]);
  return <div ref={ref} className={`inline-block will-change-transform ${className}`}>{children}</div>;
}
