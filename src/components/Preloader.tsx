import { useEffect, useRef, useState } from 'react';
import { featured, photos } from '../lib/data';
import { gsap, prefersReducedMotion } from '../lib/motion';
import { NAME } from '../content';

/** Pré-carrega as fotos do filme + primeiras da galeria e abre a cortina. */
export default function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const urls = Array.from(new Set([...featured.map((p) => p.src), ...photos.slice(0, 4).map((p) => p.thumb)]));
    let loaded = 0;
    let cancelled = false;
    const counter = { v: 0 };
    const tick = () => gsap.to(counter, { v: (loaded / urls.length) * 100, duration: 0.6, ease: 'power2.out', onUpdate: () => setPct(Math.round(counter.v)) });

    const minTime = new Promise((r) => setTimeout(r, prefersReducedMotion() ? 200 : 1600));
    const loads = urls.map(
      (u) =>
        new Promise<void>((res) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = img.onerror = () => { loaded++; tick(); res(); };
          img.src = u;
        }),
    );
    const timeout = new Promise((r) => setTimeout(r, 9000)); // nunca prende a pessoa aqui

    Promise.race([Promise.all([...loads, minTime]), timeout]).then(() => {
      if (cancelled) return;
      gsap.to(counter, { v: 100, duration: 0.4, onUpdate: () => setPct(Math.round(counter.v)) });
      const tl = gsap.timeline({ delay: 0.45, onComplete: () => done.current() });
      tl.to('[data-pl-inner]', { yPercent: -40, opacity: 0, duration: 0.8, ease: 'power3.in' })
        .to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '-=0.3');
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <div ref={root} className="fixed inset-0 z-[80] grid place-items-center bg-ink" style={{ clipPath: 'inset(0 0 0% 0)' }}>
      <div data-pl-inner className="flex flex-col items-center gap-6 px-6 text-center">
        <span className="stamp text-gold/70">Revelando memórias</span>
        <div className="font-serif text-[22vw] leading-none font-light tabular-nums text-cream md:text-[12rem]">
          {String(pct).padStart(2, '0')}
          <span className="text-rose">%</span>
        </div>
        <div className="relative h-px w-48 overflow-hidden bg-cream/10">
          <div className="absolute inset-y-0 left-0 bg-gold" style={{ width: `${pct}%` }} />
        </div>
        <span className="font-serif text-lg italic text-cream/60">para {NAME}</span>
      </div>
    </div>
  );
}
