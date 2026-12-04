import { useEffect, useState } from 'react';
import Preloader from './components/Preloader';
import Hero from './components/Hero';
import ScrollFilm from './components/ScrollFilm';
import Gallery from './components/Gallery';
import Journey from './components/Journey';
import Letter from './components/Letter';
import Finale from './components/Finale';
import Cursor from './components/Cursor';
import ProgressRail from './components/ProgressRail';
import { initSmoothScroll, lockScroll, ScrollTrigger } from './lib/motion';

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initSmoothScroll();
    lockScroll(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    lockScroll(false);
    // fontes/imagens podem mudar alturas → recalcula pins
    const t = setTimeout(() => ScrollTrigger.refresh(), 300);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => clearTimeout(t);
  }, [ready]);

  return (
    <>
      <div className="grain" aria-hidden />
      <Cursor />
      <ProgressRail show={ready} />
      {!ready && <Preloader onDone={() => setReady(true)} />}
      <main className="relative">
        <Hero start={ready} />
        <ScrollFilm />
        <Gallery />
        <Journey />
        <Letter />
        <Finale />
      </main>
    </>
  );
}
