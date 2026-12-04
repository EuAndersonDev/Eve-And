import { useEffect, useRef } from 'react';
import { featured, memories } from '../lib/data';
import { gsap, ScrollTrigger } from '../lib/motion';
import { stampDate } from '../lib/format';
import { FILM_LINES } from '../content';

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Filme sincronizado ao scroll.
 * - Se existir vídeo em memories.json → scrub de currentTime (versão mobile com keyframes densos).
 * - Senão → sequência cinematográfica em <canvas> com as fotos destacadas (Ken Burns + crossfade + film burn).
 */
export default function ScrollFilm() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const frameLabel = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const vid = memories.videos[0];

  useEffect(() => {
    const sec = section.current!;
    const state = { p: 0, drawn: -1 };
    const frames = featured;
    const imgs: HTMLImageElement[] = frames.map((f) => {
      const i = new Image();
      i.decoding = 'async';
      i.src = f.src;
      return i;
    });

    /* ---------- render canvas ---------- */
    const c = canvas.current;
    const ctx = c?.getContext('2d') ?? null;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      if (!c || !ctx) return;
      w = c.clientWidth; h = c.clientHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.drawn = -1;
    };
    const drawCover = (img: HTMLImageElement, alpha: number, zoom: number, dir: number) => {
      if (!ctx || !img.complete || !img.naturalWidth || alpha <= 0) return;
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      const pan = (zoom - 1) * 0.5 * dir;
      const x = (w - dw) / 2 + pan * w * 0.6;
      const y = (h - dh) * 0.38;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, x, y, dw, dh);
      ctx.globalAlpha = 1;
    };
    const render = () => {
      if (!ctx || vid || !imgs.length) return;
      if (Math.abs(state.drawn - state.p) < 0.0004) return;
      state.drawn = state.p;
      const n = imgs.length;
      const f = Math.min(n - 1.0001, state.p * (n - 1));
      const i = Math.floor(f);
      const t = f - i;
      ctx.fillStyle = '#0F080A';
      ctx.fillRect(0, 0, w, h);
      const blend = smooth(0.55, 1, t);
      drawCover(imgs[i], 1, 1.06 + t * 0.12, i % 2 ? 1 : -1);
      if (i + 1 < n) drawCover(imgs[i + 1], blend, 1.06 + Math.max(0, t - 0.55) * 0.12, (i + 1) % 2 ? 1 : -1);
      // color grade vinho
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(80,30,40,0.35)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(15,8,10,0.38)';
      ctx.fillRect(0, 0, w, h);
      // film burn na transição
      const burn = Math.sin(Math.PI * blend) * 0.5;
      if (burn > 0.01) {
        ctx.globalCompositeOperation = 'screen';
        const g = ctx.createRadialGradient(w * 0.85, h * 0.2, 0, w * 0.85, h * 0.2, Math.max(w, h) * 0.9);
        g.addColorStop(0, `rgba(248,200,120,${burn})`);
        g.addColorStop(0.4, `rgba(200,109,115,${burn * 0.6})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      // vinheta
      const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
      v.addColorStop(0, 'rgba(15,8,10,0)');
      v.addColorStop(1, 'rgba(15,8,10,0.92)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, w, h);

      const cur = frames[Math.round(f)];
      if (frameLabel.current && cur)
        frameLabel.current.textContent = `FRAME ${String(Math.round(f) + 1).padStart(2, '0')}/${String(n).padStart(2, '0')} · ${stampDate(cur.takenAt)}`;
    };

    /* ---------- vídeo ---------- */
    const v = video.current;
    let duration = 0;
    if (v && vid) {
      const onMeta = () => { duration = v.duration || 0; };
      v.addEventListener('loadedmetadata', onMeta);
      if (v.readyState >= 1) onMeta();
      // iOS: precisa de um play/pause num gesto para liberar seek fluido
      const unlock = () => { v.play().then(() => v.pause()).catch(() => {}); };
      window.addEventListener('touchstart', unlock, { once: true, passive: true });
    }
    let lastSeek = 0;
    const seek = () => {
      if (!v || !duration) return;
      const target = state.p * (duration - 0.05);
      if (Math.abs(target - lastSeek) < 1 / 60) return;
      lastSeek = target;
      if ('fastSeek' in v && /iP(hone|ad)/.test(navigator.userAgent)) (v as HTMLVideoElement).fastSeek(target);
      else v.currentTime = target;
      if (frameLabel.current) frameLabel.current.textContent = `T+${target.toFixed(2)}s · ${stampDate(vid!.takenAt)}`;
    };

    resize();
    window.addEventListener('resize', resize);
    imgs.forEach((im) => (im.onload = () => (state.drawn = -1)));

    const tick = () => { render(); seek(); };
    gsap.ticker.add(tick);

    const ctxG = gsap.context(() => {
      // progresso suavizado (scrub 0.5) → state.p
      gsap.to(state, {
        p: 1,
        ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
        onUpdate: () => { if (bar.current) bar.current.style.transform = `scaleX(${state.p})`; },
      });
      // frases sincronizadas
      const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
      tl.set({}, {}, 1); // duração total = 1 → posições = progresso
      sec.querySelectorAll<HTMLElement>('[data-film-line]').forEach((el, idx) => {
        const at = FILM_LINES[idx].at;
        tl.fromTo(el, { opacity: 0, yPercent: 30, filter: 'blur(12px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.06, ease: 'power2.out' }, at - 0.04);
        tl.fromTo(el.querySelectorAll('[data-w]'), { yPercent: 110 }, { yPercent: 0, stagger: 0.008, duration: 0.05, ease: 'power3.out' }, at - 0.04);
        tl.to(el, { opacity: 0, yPercent: -30, filter: 'blur(12px)', duration: 0.06, ease: 'power2.in' }, at + 0.1);
      });
    }, sec);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
      ctxG.revert();
      ScrollTrigger.refresh();
    };
  }, [vid]);

  const words = (s: string) =>
    s.split(' ').map((w, i) => (
      <span key={i} className="line-mask mr-[0.25em] inline-block">
        <span data-w className="inline-block">{w}</span>
      </span>
    ));

  return (
    <section id="filme" ref={section} className="relative h-[520vh] md:h-[600vh]" aria-label="Filme">
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {vid ? (
          <video
            ref={video}
            className="absolute inset-0 h-full w-full object-cover opacity-80"
            muted
            playsInline
            preload="auto"
            poster={vid.poster}
          >
            <source src={vid.mobile} media="(max-width: 767px)" type="video/mp4" />
            <source src={vid.src} type="video/mp4" />
          </video>
        ) : (
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
        )}

        {/* letterbox cinematográfico */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[7svh] bg-ink" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[7svh] bg-ink" />

        {/* frases */}
        <div className="absolute inset-0 grid place-items-center px-6">
          {FILM_LINES.map((l, i) => (
            <p
              key={i}
              data-film-line
              className="absolute max-w-[18ch] text-center font-serif text-[11vw] leading-[1.02] font-light text-cream opacity-0 md:max-w-[22ch] md:text-[5.4vw]"
              style={{ textShadow: '0 4px 40px rgba(15,8,10,.7)' }}
            >
              {words(l.text)}
              {l.em && (
                <>
                  <br />
                  <em className="text-rose">{words(l.em)}</em>
                </>
              )}
            </p>
          ))}
        </div>

        {/* HUD */}
        <div className="absolute inset-x-4 bottom-[calc(7svh+12px)] flex items-center gap-3 md:inset-x-10">
          <span ref={frameLabel} className="stamp shrink-0 text-gold/80">FRAME 01</span>
          <div className="relative h-px flex-1 bg-cream/15">
            <div ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-gold" />
          </div>
        </div>
        <span className="stamp absolute left-4 top-[calc(7svh+12px)] text-cream/40 md:left-10">capítulo I · nós</span>
      </div>
    </section>
  );
}
