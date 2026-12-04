import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { photos } from '../lib/data';
import { gsap, prefersReducedMotion } from '../lib/motion';
import { monthLabel, parts } from '../lib/format';
import { JOURNEY, RELATIONSHIP_START } from '../content';

function useElapsed(fromIso: string) {
  const from = useMemo(() => new Date(fromIso).getTime(), [fromIso]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((now - from) / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** Cada algarismo rola verticalmente quando muda (só transform + opacity). */
function Roll({ ch }: { ch: string }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={ch}
          className="inline-block"
          initial={reduce ? false : { y: '-100%', opacity: 0, filter: 'blur(4px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={reduce ? undefined : { y: '100%', opacity: 0, filter: 'blur(4px)' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          {ch}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Digit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-serif text-5xl leading-none font-light text-cream [font-variant-numeric:lining-nums_tabular-nums] md:text-8xl">
        {String(value).padStart(2, '0').split('').map((c, i) => <Roll key={i} ch={c} />)}
      </span>
      <span className="stamp mt-3 text-gold/80">{label}</span>
    </div>
  );
}

export default function Journey() {
  const root = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const t = useElapsed(RELATIONSHIP_START);

  // capítulos = meses com fotos (derivado do EXIF)
  const chapters = useMemo(() => {
    const map = new Map<string, typeof photos>();
    photos.forEach((p) => {
      const d = parts(p.takenAt);
      const k = d ? `${d.y}-${String(d.mo).padStart(2, '0')}` : 'zz';
      map.set(k, [...(map.get(k) ?? []), p]);
    });
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, ps]) => ({ k, label: monthLabel(ps[0].takenAt), ps }));
  }, []);

  useEffect(() => {
    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      // contador entra com número rolando
      gsap.from('[data-j-counter] > *', {
        opacity: 0, y: 40, stagger: 0.1, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: '[data-j-counter]', start: 'top 85%' },
      });
      // linha do tempo desenhada pelo scroll
      const el = path.current;
      if (el) {
        const len = el.getTotalLength();
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: reduce ? 0 : len });
        if (!reduce)
          gsap.to(el, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '[data-j-line]', start: 'top 70%', end: 'bottom 70%', scrub: 0.6 } });
      }
      gsap.utils.toArray<HTMLElement>('[data-j-item]').forEach((it) => {
        gsap.from(it.querySelectorAll('[data-j-fade]'), {
          opacity: 0, y: 30, stagger: 0.08, duration: 1, ease: 'power3.out',
          scrollTrigger: { trigger: it, start: 'top 75%' },
        });
        gsap.from(it.querySelector('[data-j-node]'), {
          scale: 0, duration: 0.8, ease: 'back.out(3)', scrollTrigger: { trigger: it, start: 'top 70%' },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="jornada" ref={root} className="relative overflow-hidden bg-wine px-4 py-32 md:px-10 md:py-48" aria-label="Nossa jornada">
      <div aria-hidden className="pointer-events-none absolute -right-40 top-20 h-[480px] w-[480px] rounded-full bg-rose/10 blur-[120px]" />
      <div className="mx-auto max-w-5xl">
        <p className="stamp mb-5 text-gold">capítulo III · tempo</p>
        <h2 className="font-serif text-[15vw] leading-[0.9] font-light md:text-[8vw]">
          {JOURNEY.title.split(' ')[0]} <em className="text-rose">{JOURNEY.title.split(' ').slice(1).join(' ')}</em>
        </h2>

        <div className="mt-20 text-center">
          <p className="font-serif text-xl italic text-cream/70">{JOURNEY.counterLabel}</p>
          <div data-j-counter className="mt-8 grid grid-cols-4 gap-2 md:gap-8" aria-live="off">
            <Digit value={t.days} label="dias" />
            <Digit value={t.hours} label="horas" />
            <Digit value={t.minutes} label="min" />
            <Digit value={t.seconds} label="seg" />
          </div>
          <div className="hairline mx-auto mt-14 w-2/3" />
        </div>

        {/* linha do tempo */}
        <div data-j-line className="relative mt-24 md:mt-32">
          <svg aria-hidden className="absolute left-4 top-0 h-full w-8 md:left-1/2 md:-translate-x-1/2" preserveAspectRatio="none" viewBox="0 0 20 1000">
            <path d="M10 0 C 18 120, 2 240, 10 360 S 18 600, 10 720 S 2 900, 10 1000" fill="none" stroke="url(#jg)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" ref={path} />
            <defs>
              <linearGradient id="jg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#D4AF37" />
                <stop offset="1" stopColor="#C86D73" />
              </linearGradient>
            </defs>
          </svg>

          <ol className="relative space-y-24 md:space-y-36">
            {chapters.map((c, i) => {
              const right = i % 2 === 1;
              return (
                <li key={c.k} data-j-item className={`relative pl-14 md:w-1/2 md:pl-0 ${right ? 'md:ml-auto md:pl-16' : 'md:pr-16 md:text-right'}`}>
                  <span data-j-node className={`absolute left-[11px] top-2 h-3 w-3 rotate-45 border border-gold bg-ink md:top-3 ${right ? 'md:-left-[7px]' : 'md:left-auto md:-right-[7px]'}`} />
                  <p data-j-fade className="stamp text-gold">capítulo {String(i + 1).padStart(2, '0')}</p>
                  <h3 data-j-fade className="mt-2 font-serif text-4xl capitalize italic md:text-5xl">{c.label}</h3>
                  <p data-j-fade className="mt-2 text-sm text-cream/55">
                    {c.ps.length} {c.ps.length === 1 ? 'memória guardada' : 'memórias guardadas'}
                    {c.ps.find((p) => p.caption)?.caption ? ` · “${c.ps.find((p) => p.caption)!.caption}”` : ''}
                  </p>
                  <div data-j-fade className={`group/fan mt-5 flex gap-2 ${right ? '' : 'md:justify-end'}`}>
                    {c.ps.slice(0, 3).map((p, k) => (
                      <img
                        key={p.id}
                        src={p.thumb}
                        alt=""
                        loading="lazy"
                        className="h-24 w-20 rounded-[2px] object-cover ring-1 ring-cream/10 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] [transform:rotate(var(--r))] group-hover/fan:[transform:translateX(var(--fx))_translateY(-6px)_rotate(var(--fr))] hover:!ring-gold/60 md:h-32 md:w-24"
                        style={{ ['--r' as string]: `${(k - 1) * 3}deg`, ['--fr' as string]: `${(k - 1) * 9}deg`, ['--fx' as string]: `${(k - 1) * 14}px` }}
                      />
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
