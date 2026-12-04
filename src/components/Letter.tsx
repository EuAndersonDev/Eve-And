import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';
import { LETTER, SIGNATURE } from '../content';

/** Carta: cada palavra acende conforme o scroll (efeito "leitura guiada"). */
export default function Letter() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray<HTMLElement>('[data-lw]');
      if (prefersReducedMotion()) { gsap.set(words, { opacity: 1 }); return; }
      gsap.fromTo(
        words,
        { opacity: 0.12 },
        { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '[data-letter]', start: 'top 70%', end: 'bottom 60%', scrub: 0.4 } },
      );
      gsap.from('[data-sign]', { opacity: 0, y: 20, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '[data-sign]', start: 'top 90%' } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="carta" ref={root} className="relative bg-ink px-6 py-32 md:py-56" aria-label="Carta">
      <div className="mx-auto max-w-3xl">
        <p className="stamp mb-12 text-gold">capítulo IV · carta</p>
        <div data-letter className="space-y-8 font-serif text-[7.4vw] leading-[1.22] font-light text-cream md:text-[2.6rem]">
          {LETTER.map((para, i) => (
            <p key={i} className={i === 0 ? 'italic text-rose' : ''}>
              {para.split(' ').map((w, k) => (
                <span key={k} data-lw className="inline">
                  {w}{' '}
                </span>
              ))}
            </p>
          ))}
        </div>
        <p data-sign className="mt-16 text-right font-serif text-3xl italic text-gold">— {SIGNATURE}</p>
      </div>
    </section>
  );
}
