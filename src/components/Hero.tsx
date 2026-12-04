import { useEffect, useRef } from 'react';
import { featured } from '../lib/data';
import { gsap, prefersReducedMotion, scrollTo } from '../lib/motion';
import { HERO, NAME, NICKNAME } from '../content';
import Particles from './Particles';
import Magnetic from './Magnetic';

export default function Hero({ start }: { start: boolean }) {
  const root = useRef<HTMLElement>(null);
  const bg = featured[featured.length - 1] ?? featured[0];

  // Estado inicial (escondido) assim que monta
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('[data-h-char]', { yPercent: 115, rotate: 6 });
      gsap.set('[data-h-bg]', { clipPath: 'circle(0% at 50% 55%)', scale: 1.25 });
      gsap.set('[data-h-fade]', { opacity: 0, y: 24 });
      gsap.set('[data-h-nick]', { clipPath: 'inset(0 100% 0 0)' });
    }, root);
    return () => ctx.revert();
  }, []);

  // Revelação cinematográfica + parallax de saída
  useEffect(() => {
    if (!start) return;
    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to('[data-h-bg]', { clipPath: 'circle(75% at 50% 55%)', scale: 1, duration: reduce ? 0.01 : 2.4, ease: 'expo.inOut' })
        .to('[data-h-char]', { yPercent: 0, rotate: 0, duration: reduce ? 0.01 : 1.6, stagger: 0.07 }, '-=1.5')
        .to('[data-h-nick]', { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'power4.inOut' }, '-=1.1')
        .to('[data-h-fade]', { opacity: 1, y: 0, duration: 1.2, stagger: 0.12 }, '-=1');

      if (!reduce) {
        gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
          .to('[data-h-title]', { yPercent: -35, scale: 0.92, opacity: 0, ease: 'none' }, 0)
          .to('[data-h-bg]', { yPercent: 18, scale: 1.12, filter: 'blur(6px) brightness(.5)', ease: 'none' }, 0);
      }
    }, root);
    return () => ctx.revert();
  }, [start]);

  return (
    <section ref={root} className="relative h-[100dvh] min-h-[560px] overflow-hidden" aria-label="Abertura">
      {/* Foto de fundo revelada por máscara circular */}
      <div data-h-bg className="absolute inset-0 will-change-transform">
        {bg && <img src={bg.src} alt="" className="h-full w-full object-cover" style={{ objectPosition: '50% 35%' }} />}
        <div className="absolute inset-0 bg-ink/55" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-transparent to-ink" />
        <div className="vignette absolute inset-0" />
      </div>
      <Particles />

      {/* Marcas de enquadramento estilo câmera */}
      <div aria-hidden className="pointer-events-none absolute inset-4 md:inset-8" data-h-fade>
        {['left-0 top-0 border-l border-t', 'right-0 top-0 border-r border-t', 'left-0 bottom-0 border-l border-b', 'right-0 bottom-0 border-r border-b'].map((c) => (
          <span key={c} className={`absolute h-5 w-5 border-gold/50 ${c}`} />
        ))}
        <span className="stamp absolute left-7 top-1 text-cream/50">● REC</span>
        <span className="stamp absolute right-7 top-1 text-cream/50">EVE &amp; AND</span>
      </div>

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 text-center">
        <p data-h-fade className="stamp mb-6 text-gold">{HERO.kicker}</p>
        <h1 data-h-title className="will-change-transform">
          <span className="sr-only">{NAME}</span>
          <span aria-hidden className="flex justify-center overflow-hidden pb-[0.06em] font-serif text-[23vw] leading-[0.85] font-light tracking-[-0.03em] md:text-[15vw] xl:text-[13rem]">
            {NAME.split('').map((c, i) => (
              <span key={i} data-h-char className={`inline-block will-change-transform ${i === 0 ? 'gold-text italic' : 'text-cream'}`}>
                {c}
              </span>
            ))}
          </span>
          <span data-h-nick className="mt-2 block font-serif text-3xl italic text-rose md:text-5xl">{NICKNAME}</span>
        </h1>
        <p data-h-fade className="mt-8 max-w-xs text-sm leading-relaxed text-cream/65 md:max-w-md md:text-base">{HERO.sub}</p>
      </div>

      {/* Indicador de scroll magnético */}
      <div data-h-fade className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-10 -translate-x-1/2">
        <Magnetic strength={0.5}>
          <button
            type="button"
            data-cursor="rolar"
            onClick={() => scrollTo('#filme')}
            className="group relative grid h-20 w-20 place-items-center rounded-full border border-gold/40 bg-ink/30 backdrop-blur-sm"
            aria-label="Começar"
          >
            <span className="absolute inset-0 rounded-full border border-gold/40 motion-safe:animate-[pulse-ring_2.4s_ease-out_infinite]" />
            <span className="relative h-8 w-px overflow-hidden bg-cream/15">
              <span className="absolute left-0 top-0 h-1/3 w-px bg-gold motion-safe:animate-[scroll-dot_1.8s_cubic-bezier(.77,0,.175,1)_infinite]" />
            </span>
            <span className="stamp absolute -bottom-6 text-cream/50">role</span>
          </button>
        </Magnetic>
      </div>
    </section>
  );
}
