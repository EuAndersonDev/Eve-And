import { useEffect, useMemo, useRef, useState } from 'react';
import { photos } from '../lib/data';
import { gsap, isFinePointer, prefersReducedMotion } from '../lib/motion';
import { coords, longDate, parts, stampDate } from '../lib/format';
import { GALLERY } from '../content';
import type { Photo } from '../types';
import Lightbox from './Lightbox';

// Composição editorial assimétrica no desktop (ciclo de 6); no mobile alterna larguras/lados.
const DESK = [
  'md:col-span-6 md:col-start-1',
  'md:col-span-5 md:col-start-8 md:mt-48',
  'md:col-span-7 md:col-start-3',
  'md:col-span-4 md:col-start-1 md:-mt-16',
  'md:col-span-6 md:col-start-6 md:mt-24',
  'md:col-span-5 md:col-start-8 md:-mt-10',
];
const MOB = ['w-[86%] ml-0', 'w-[74%] ml-auto', 'w-full', 'w-[78%] ml-[6%]', 'w-[82%] ml-auto', 'w-[70%] ml-0'];
const SPEEDS = [0.9, 1.25, 1, 1.35, 0.85, 1.15];

function Card({ p, i, onOpen }: { p: Photo; i: number; onOpen: () => void }) {
  const tilt = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = tilt.current;
    if (!el || !isFinePointer() || prefersReducedMotion()) return;
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
      el.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    const leave = () => { rx(0); ry(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);

  const c = coords(p.gps);
  const n = String(i + 1).padStart(2, '0');

  return (
    <figure
      data-card
      data-speed={SPEEDS[i % SPEEDS.length]}
      className={`relative mb-20 md:mb-0 ${MOB[i % MOB.length]} md:w-auto md:ml-0 ${DESK[i % DESK.length]}`}
      style={{ perspective: 1000 }}
    >
      <div ref={tilt} className="group relative [transform-style:preserve-3d]">
        <button
          type="button"
          onClick={onOpen}
          data-cursor="abrir"
          aria-label={`Abrir foto ${n}${p.caption ? `: ${p.caption}` : ''}`}
          data-reveal
          className="relative block w-full overflow-hidden rounded-[2px] bg-wine shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)]"
          style={{ aspectRatio: `${p.width} / ${p.height}`, backgroundImage: `url(${p.lqip})`, backgroundSize: 'cover' }}
        >
          <img
            data-img
            src={p.src}
            srcSet={`${p.thumb} 480w, ${p.src} ${p.width}w`}
            sizes="(min-width: 768px) 45vw, 90vw"
            width={p.width}
            height={p.height}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            alt={p.caption ?? `Memória de ${longDate(p.takenAt)}`}
            className="h-full w-full scale-[1.15] object-cover transition-[filter] duration-700 group-hover:saturate-[1.15]"
          />
          {/* shimmer até a foto carregar */}
          <span aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${loaded ? 'opacity-0' : 'opacity-100'}`}>
            <span className="absolute inset-y-0 -left-full w-full animate-shimmer bg-gradient-to-r from-transparent via-cream/10 to-transparent" />
          </span>
          {/* brilho que segue o ponteiro */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{ background: 'radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(212,175,55,.22), transparent 45%)' }}
          />
          <span className="absolute inset-0 ring-1 ring-inset ring-cream/10" aria-hidden />
        </button>

        {/* Etiqueta estilo filme / passaporte */}
        <figcaption
          className="absolute -bottom-12 left-3 right-3 flex items-start justify-between gap-3 border border-gold/30 bg-ink/85 px-3 py-2 backdrop-blur md:-bottom-10 md:left-auto md:right-[-12px] md:max-w-[85%] md:-rotate-[1.5deg]"
          style={{ transform: 'translateZ(40px)' }}
        >
          <div className="min-w-0">
            <div className="stamp text-gold">№ {n} · {stampDate(p.takenAt)}</div>
            <div className="stamp mt-1 truncate text-cream/60">
              ⌖ {p.place}
              {c && <span className="ml-2 text-cream/40">{c}</span>}
            </div>
            {p.caption && <div className="mt-1 font-serif text-base italic leading-tight text-cream">{p.caption}</div>}
          </div>
          <span className="stamp shrink-0 text-rose">{p.camera?.toLowerCase().includes('samsung') ? 'TAB' : 'G73'}</span>
        </figcaption>
      </div>
    </figure>
  );
}

export default function Gallery() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  // agrupa por dia (já vem ordenado pelo EXIF)
  const groups = useMemo(() => {
    const out: { key: string; label: string; items: { p: Photo; i: number }[] }[] = [];
    photos.forEach((p, i) => {
      const d = parts(p.takenAt);
      const key = d ? `${d.y}-${d.mo}-${d.d}` : 'x';
      let g = out.find((x) => x.key === key);
      if (!g) out.push((g = { key, label: longDate(p.takenAt), items: [] }));
      g.items.push({ p, i });
    });
    return out;
  }, []);

  useEffect(() => {
    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      gsap.from('[data-g-title] [data-w]', {
        yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '[data-g-title]', start: 'top 85%' },
      });
      gsap.utils.toArray<HTMLElement>('[data-card]').forEach((card) => {
        const btn = card.querySelector('[data-reveal]');
        const img = card.querySelector('[data-img]');
        gsap.fromTo(btn, { clipPath: 'inset(100% 0 0 0)' }, {
          clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut',
          scrollTrigger: { trigger: card, start: 'top 90%' },
        });
        if (reduce) return;
        // parallax interno da imagem
        gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: card, scrub: true } });
        // parallax do card em velocidades diferentes (data-speed)
        const speed = parseFloat(card.dataset.speed || '1');
        gsap.fromTo(card, { y: (speed - 1) * 220 }, { y: -(speed - 1) * 220, ease: 'none', scrollTrigger: { trigger: card, scrub: true } });
      });
      gsap.utils.toArray<HTMLElement>('[data-day]').forEach((d) =>
        gsap.from(d, { opacity: 0, x: -20, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: d, start: 'top 88%' } }),
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="galeria" ref={root} className="relative bg-ink px-4 pb-40 pt-32 md:px-10 md:pt-48" aria-label="Galeria">
      <header className="mx-auto mb-24 max-w-6xl md:mb-36">
        <p className="stamp mb-5 text-gold">capítulo II · arquivo</p>
        <h2 data-g-title className="font-serif text-[16vw] leading-[0.9] font-light md:text-[9vw]">
          {GALLERY.title.split(' ').map((w, i) => (
            <span key={i} className="line-mask mr-[0.2em] inline-block">
              <span data-w className={`inline-block ${i === 1 ? 'italic text-rose' : ''}`}>{w}</span>
            </span>
          ))}
        </h2>
        <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <p className="max-w-sm text-sm leading-relaxed text-cream/60 md:text-base">{GALLERY.intro}</p>
          <p className="stamp text-cream/40">{photos.length} memórias · ordenadas pelo EXIF</p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl">
        {groups.map((g) => (
          <div key={g.key} className="mb-16 md:mb-40">
            <div data-day className="sticky top-4 z-20 mb-10 flex items-center gap-3 md:top-8">
              <span className="h-2 w-2 rotate-45 bg-gold" />
              <span className="rounded-full border border-cream/10 bg-ink/80 px-3 py-1.5 font-serif text-lg italic text-cream backdrop-blur md:text-2xl">
                {g.label}
              </span>
            </div>
            <div className="md:grid md:grid-cols-12 md:gap-x-6 md:gap-y-40">
              {g.items.map(({ p, i }) => (
                <Card key={p.id} p={p} i={i} onOpen={() => setOpen(i)} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <Lightbox index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </section>
  );
}
