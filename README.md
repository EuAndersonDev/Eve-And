# Eve-And

Lembranças relacionamento — uma declaração cinematográfica para a Evellyn ("Minha pequena").

**Stack:** React + Vite + TypeScript + Tailwind v4 + GSAP/ScrollTrigger + Lenis + Framer Motion.

## Rodando

```bash
npm install
npm run media   # lê ./assets → EXIF + geocoding + WebP → src/data/memories.json
npm run dev
npm run build
```

## Pipeline de mídia (`scripts/build-media.mjs`)

1. Lê fotos e vídeos de `./assets` (ou `./public/media/raw`).
2. Extrai `DateTimeOriginal` e `GPSLatitude/GPSLongitude` com **exifr**.
3. Geocoding reverso via Nominatim (OSM) com cache em `scripts/.geocache.json` e 1 req/s. Sem GPS → `"Momento nosso"`.
4. Gera `.webp` (máx. 1440px) + miniatura 480px + placeholder LQIP com **sharp**, aplicando a orientação EXIF.
5. Vídeos (se houver e o `ffmpeg` existir): `-movflags +faststart -pix_fmt yuv420p -g 15` + versão mobile `-g 5` para scrub liso no iOS/Android. O primeiro vídeo substitui automaticamente o filme em canvas.

Ajustes manuais por foto (legenda, lugar, data, rotação, destaque no filme, ocultar) ficam em `scripts/overrides.json`.

## Personalizar

Todos os textos e a **data de início do namoro** ficam em `src/content.ts`.

## Capítulos

0. Preloader com contador e cortina
1. Hero 100dvh — máscara circular + letras reveladas, poeira dourada, grão de filme, botão de scroll magnético
2. Filme do scroll — canvas sticky com Ken Burns/crossfade/film burn (ou vídeo com scrub), frases sincronizadas
3. Galeria cronológica com carimbo EXIF, parallax por `data-speed`, tilt 3D, modal fullscreen com swipe
4. Nossa jornada — contador em tempo real + linha do tempo desenhada pelo scroll
5. Carta com leitura guiada palavra por palavra
6. Final — "Eu te amo, minha pequena." com explosão de corações
