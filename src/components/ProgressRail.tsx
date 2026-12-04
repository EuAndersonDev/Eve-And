import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ScrollTrigger } from '../lib/motion';

const CHAPTERS = [
  { id: 'filme', label: 'I · nós' },
  { id: 'galeria', label: 'II · arquivo' },
  { id: 'jornada', label: 'III · tempo' },
  { id: 'carta', label: 'IV · carta' },
  { id: 'final', label: '♥' },
];

/** Navegação espacial: progresso total (transform scaleX) + capítulo atual com troca animada. */
export default function ProgressRail({ show }: { show: boolean }) {
  const [current, setCurrent] = useState<number>(-1);
  const [p, setP] = useState(0);

  useEffect(() => {
    if (!show) return;
    const triggers = CHAPTERS.map((c, i) =>
      ScrollTrigger.create({
        trigger: `#${c.id}`,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && setCurrent(i),
        onLeaveBack: () => i === 0 && setCurrent(-1),
      }),
    );
    const total = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => setP(s.progress) });
    return () => { triggers.forEach((t) => t.kill()); total.kill(); };
  }, [show]);

  const visible = show && current >= 0;

  return (
    <motion.div
      aria-hidden
      initial={false}
      animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : -12 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[65] pt-[env(safe-area-inset-top)]"
    >
      <div className="h-[2px] w-full bg-cream/5">
        <div className="h-full origin-left bg-gradient-to-r from-gold to-rose" style={{ transform: `scaleX(${p})` }} />
      </div>
      <div className="flex justify-end px-4 pt-2 md:px-8">
        <div className="relative h-5 overflow-hidden rounded-full border border-cream/10 bg-ink/70 px-3 backdrop-blur">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={current}
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '-100%', opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="stamp block leading-5 text-gold"
            >
              {CHAPTERS[current]?.label ?? ''}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
