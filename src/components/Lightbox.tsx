import { useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { photos } from '../lib/data';
import { coords, longDate, stampDate } from '../lib/format';
import { lockScroll } from '../lib/motion';

type Props = { index: number | null; onClose: () => void; onIndex: (i: number) => void };

const variants = {
  enter: (d: number) => ({ x: d > 0 ? '60%' : '-60%', opacity: 0, scale: 0.92, filter: 'blur(8px)' }),
  center: { x: 0, opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: (d: number) => ({ x: d > 0 ? '-60%' : '60%', opacity: 0, scale: 0.92, filter: 'blur(8px)' }),
};

/** Modal fullscreen com swipe horizontal (navegar) e vertical (fechar). */
export default function Lightbox({ index, onClose, onIndex }: Props) {
  const [dir, setDir] = useState(0);
  const open = index !== null;
  const p = open ? photos[index] : null;

  const go = (d: number) => {
    if (index === null) return;
    setDir(d);
    onIndex((index + d + photos.length) % photos.length);
  };

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); lockScroll(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    if (Math.abs(offset.y) > Math.abs(offset.x) && (offset.y > 120 || velocity.y > 600)) return onClose();
    if (offset.x < -80 || velocity.x < -500) go(1);
    else if (offset.x > 80 || velocity.x > 500) go(-1);
  };

  return (
    <AnimatePresence>
      {open && p && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Foto em tela cheia"
          className="fixed inset-0 z-[70] flex flex-col bg-ink/95 backdrop-blur-xl"
          initial={{ clipPath: 'inset(50% 0 50% 0)' }}
          animate={{ clipPath: 'inset(0% 0 0% 0)' }}
          exit={{ clipPath: 'inset(50% 0 50% 0)' }}
          transition={{ duration: 0.7, ease: [0.77, 0, 0.175, 1] }}
        >
          <div className="flex items-center justify-between px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] md:px-8">
            <span className="stamp text-gold">
              {String(index! + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
            </span>
            <button onClick={onClose} data-cursor="fechar" className="stamp rounded-full border border-cream/20 px-4 py-2 text-cream transition-[border-color,color,transform] duration-300 hover:border-gold hover:text-gold active:scale-95" aria-label="Fechar">
              fechar ✕
            </button>
          </div>

          <div className="relative flex-1 overflow-hidden">
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.img
                key={p.id}
                src={p.src}
                alt={p.caption ?? `Memória de ${longDate(p.takenAt)}`}
                custom={dir}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                drag
                dragSnapToOrigin
                dragElastic={0.6}
                onDragEnd={onDragEnd}
                className="absolute inset-0 m-auto max-h-full max-w-full touch-none object-contain px-2 md:px-20"
                draggable={false}
              />
            </AnimatePresence>
            <button onClick={() => go(-1)} aria-label="Anterior" data-cursor="" className="absolute left-2 top-1/2 hidden -translate-y-1/2 p-4 font-serif text-4xl text-cream/60 transition-[color,transform] duration-300 hover:-translate-x-1 hover:text-gold active:scale-90 md:block">‹</button>
            <button onClick={() => go(1)} aria-label="Próxima" data-cursor="" className="absolute right-2 top-1/2 hidden -translate-y-1/2 p-4 font-serif text-4xl text-cream/60 transition-[color,transform] duration-300 hover:translate-x-1 hover:text-gold active:scale-90 md:block">›</button>
          </div>

          <motion.div
            key={`cap-${p.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-center"
          >
            <div className="stamp text-gold">{stampDate(p.takenAt)} · ⌖ {p.place}</div>
            {coords(p.gps) && <div className="stamp mt-1 text-cream/40">{coords(p.gps)}</div>}
            <p className="mt-2 font-serif text-2xl italic text-cream">{p.caption ?? longDate(p.takenAt)}</p>
            <p className="stamp mt-3 text-cream/30 md:hidden">← deslize · ↓ fechar</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
