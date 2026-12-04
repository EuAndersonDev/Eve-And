import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import { FINALE } from '../content';
import { photos } from '../lib/data';
import Particles from './Particles';
import Magnetic from './Magnetic';

/** Final: "Eu te amo, minha pequena." + chuva de corações no toque. */
export default function Finale() {
  const root = useRef<HTMLElement>(null);
  const burst = useRef<HTMLDivElement>(null);
  const [loved, setLoved] = useState(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 60%' } });
      tl.from('[data-f-line]', { yPercent: 110, duration: 1.6, ease: 'expo.out', stagger: 0.15 })
        .from('[data-f-cta]', { opacity: 0, scale: 0.6, duration: 1, ease: 'back.out(2)' }, '-=0.8');
      // mosaico de fundo gira lentamente com o scroll
      if (!prefersReducedMotion())
        gsap.fromTo('[data-f-mosaic]', { rotate: -8, scale: 1.3 }, { rotate: 4, scale: 1.1, ease: 'none', scrollTrigger: { trigger: root.current, scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);

  const love = (e: React.MouseEvent) => {
    setLoved(true);
    navigator.vibrate?.([30, 40, 30]);
    const host = burst.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const ox = e.clientX - rect.left, oy = e.clientY - rect.top;
    const n = prefersReducedMotion() ? 8 : 42;
    for (let i = 0; i < n; i++) {
      const h = document.createElement('span');
      h.textContent = '♥';
      h.className = 'pointer-events-none absolute select-none';
      h.style.cssText = `left:${ox}px;top:${oy}px;font-size:${12 + Math.random() * 26}px;color:${Math.random() < 0.5 ? '#C86D73' : '#D4AF37'}`;
      host.appendChild(h);
      const a = Math.random() * Math.PI * 2;
      const d = 120 + Math.random() * 260;
      gsap.fromTo(
        h,
        { x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 },
        {
          x: Math.cos(a) * d, y: Math.sin(a) * d - 120, scale: 1, rotate: (Math.random() - 0.5) * 90,
          duration: 1.6 + Math.random(), ease: 'expo.out',
          onComplete: () => { gsap.to(h, { opacity: 0, y: '+=80', duration: 1, onComplete: () => h.remove() }); },
        },
      );
    }
  };

  const mosaic = photos.slice(0, 16);

  return (
    <section id="final" ref={root} className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-ink px-4 py-24" aria-label="Final">
      <div aria-hidden className="absolute inset-0 opacity-[0.16]">
        <div data-f-mosaic className="absolute -inset-[20%] grid grid-cols-4 gap-2 md:grid-cols-8">
          {[...mosaic, ...mosaic].map((p, i) => (
            <img key={i} src={p.thumb} alt="" loading="lazy" className="aspect-[3/4] h-full w-full object-cover grayscale" />
          ))}
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_0%,#0F080A_70%)]" />
      </div>
      <Particles />

      <div ref={burst} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" />

      <div className="relative z-10 text-center">
        <h2 className="font-serif font-light leading-[0.92]">
          <span className="line-mask"><span data-f-line className="block text-[14vw] md:text-[8vw]">{FINALE.line1}</span></span>
          <span className="line-mask"><span data-f-line className="gold-text block text-[16vw] italic md:text-[10vw]">{FINALE.line2}</span></span>
        </h2>

        <div data-f-cta className="mt-16">
          <Magnetic strength={0.35}>
            <button
              type="button"
              onClick={love}
              data-cursor="♥"
              className="group relative rounded-full border border-rose/60 px-10 py-5 font-sans text-sm tracking-[0.25em] text-cream uppercase transition-colors duration-500 hover:bg-rose hover:text-ink active:scale-95"
            >
              <span className="absolute inset-0 rounded-full border border-rose/40 motion-safe:animate-[pulse-ring_2.2s_ease-out_infinite]" />
              {loved ? 'De novo ♥' : FINALE.cta}
            </button>
          </Magnetic>
          <p className={`mt-8 font-serif text-2xl italic text-rose transition-all duration-1000 ${loved ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
            {FINALE.after}
          </p>
        </div>
      </div>

      <footer className="stamp absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] text-center text-cream/30">
        Feito à mão, linha por linha · {new Date().getFullYear()}
      </footer>
    </section>
  );
}
