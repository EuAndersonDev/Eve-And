#!/usr/bin/env node
/**
 * Pipeline de assets:
 *  1. Lê todas as fotos/vídeos de ./assets (ou ./public/media/raw como fallback)
 *  2. Extrai EXIF (DateTimeOriginal + GPS) com exifr
 *  3. Geocoding reverso (Nominatim/OSM) com cache local + rate limit de 1 req/s
 *  4. Gera .webp (máx 1440px) + thumb (480px) + LQIP base64 com sharp (respeitando a orientação EXIF)
 *  5. Reencoda vídeos via ffmpeg (keyframes densos, faststart) + versão mobile
 *  6. Salva tudo em src/data/memories.json
 */
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import exifr from 'exifr';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC_DIRS = ['assets', 'public/media/raw'].map((d) => path.join(ROOT, d));
const OUT_IMG = path.join(ROOT, 'public/media/photos');
const OUT_VID = path.join(ROOT, 'public/media/video');
const DATA_FILE = path.join(ROOT, 'src/data/memories.json');
const CACHE_FILE = path.join(ROOT, 'scripts/.geocache.json');
const OVERRIDES_FILE = path.join(ROOT, 'scripts/overrides.json');

const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.heic', '.heif', '.webp', '.tif', '.tiff']);
const VID_EXT = new Set(['.mp4', '.mov', '.m4v', '.webm', '.3gp']);
const MAX_W = 1440;
const THUMB_W = 480;
const FALLBACK_PLACE = 'Momento nosso';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJSON = async (f, d) => {
  try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return d; }
};

/* ---------------- geocoding reverso com cache ---------------- */
const cache = await readJSON(CACHE_FILE, {});
let lastCall = 0;
async function reverseGeocode(lat, lon) {
  const key = `${lat.toFixed(3)},${lon.toFixed(3)}`; // ~110m de precisão → agrupa fotos do mesmo lugar
  if (cache[key]) return cache[key];
  const wait = 1100 - (Date.now() - lastCall);
  if (wait > 0) await sleep(wait); // política de uso do Nominatim: 1 req/s
  lastCall = Date.now();
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14&accept-language=pt-BR`;
    const res = await fetch(url, { headers: { 'User-Agent': 'memories-build-script/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = await res.json();
    const a = j.address ?? {};
    const local = a.suburb || a.neighbourhood || a.city_district || a.village || a.town || a.city || a.municipality;
    const city = a.city || a.town || a.municipality || a.village;
    const uf = (a['ISO3166-2-lvl4'] || '').split('-')[1] || a.state;
    const parts = [local, city !== local ? city : null].filter(Boolean);
    const label = parts.length ? `${parts.join(', ')}${uf ? `, ${uf}` : ''}` : null;
    cache[key] = label;
    await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2));
    return label;
  } catch (err) {
    console.warn(`  ⚠ geocoding falhou (${key}): ${err.message}`);
    return null;
  }
}

/* ---------------- helpers ---------------- */
function toISO(d) {
  if (!d) return null;
  if (d instanceof Date && !Number.isNaN(d.valueOf())) {
    // exifr devolve Date em horário local "flutuante"; preservamos o relógio da câmera
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  const m = String(d).match(/(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}` : null;
}
const validCoord = (v) => typeof v === 'number' && Number.isFinite(v) && v !== 0;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hasFfmpeg = () => spawnSync('ffmpeg', ['-version']).status === 0;

async function listFiles() {
  const out = [];
  for (const dir of SRC_DIRS) {
    if (!fss.existsSync(dir)) continue;
    for (const f of await fs.readdir(dir)) {
      const ext = path.extname(f).toLowerCase();
      if (IMG_EXT.has(ext) || VID_EXT.has(ext)) out.push({ file: path.join(dir, f), name: f, ext });
    }
  }
  return out;
}

/* ---------------- fotos ---------------- */
async function processPhoto({ file, name }, overrides) {
  const id = slug(path.parse(name).name);
  const ov = overrides[name] ?? overrides[id] ?? {};
  let exif = {};
  try {
    exif = (await exifr.parse(file, { tiff: true, exif: true, gps: true })) ?? {};
  } catch { /* sem EXIF */ }

  const taken = ov.date ?? toISO(exif.DateTimeOriginal || exif.CreateDate || exif.ModifyDate);
  const lat = validCoord(exif.latitude) ? exif.latitude : null;
  const lon = validCoord(exif.longitude) ? exif.longitude : null;
  let place = ov.place ?? null;
  if (!place && lat !== null && lon !== null) place = await reverseGeocode(lat, lon);

  // rotate() sem argumento aplica a orientação EXIF; override permite girar extra
  const base = () => {
    let s = sharp(file).rotate();
    return s;
  };
  let pipeline = base();
  let buf = await pipeline.toBuffer();
  if (ov.rotate) buf = await sharp(buf).rotate(ov.rotate).toBuffer();

  const meta = await sharp(buf).metadata();
  const full = sharp(buf).resize({ width: Math.min(MAX_W, meta.width), withoutEnlargement: true });
  const fullInfo = await full.clone().webp({ quality: 80, effort: 5 }).toFile(path.join(OUT_IMG, `${id}.webp`));
  await sharp(buf).resize({ width: THUMB_W }).webp({ quality: 70 }).toFile(path.join(OUT_IMG, `${id}-sm.webp`));
  const lqip = await sharp(buf).resize({ width: 24 }).blur(1).webp({ quality: 40 }).toBuffer();
  const { dominant } = await sharp(buf).stats();

  return {
    id,
    type: 'photo',
    src: `/media/photos/${id}.webp`,
    thumb: `/media/photos/${id}-sm.webp`,
    lqip: `data:image/webp;base64,${lqip.toString('base64')}`,
    width: fullInfo.width,
    height: fullInfo.height,
    color: `rgb(${dominant.r},${dominant.g},${dominant.b})`,
    takenAt: taken,
    gps: lat !== null ? { lat: +lat.toFixed(5), lon: +lon.toFixed(5) } : null,
    place: place ?? FALLBACK_PLACE,
    hasPlace: Boolean(place),
    caption: ov.caption ?? null,
    featured: Boolean(ov.featured),
    hidden: Boolean(ov.hidden),
    camera: [exif.Make, exif.Model].filter(Boolean).join(' ').replace(/\0/g, '').trim() || null,
  };
}

/* ---------------- vídeos ---------------- */
async function processVideo({ file, name }, overrides) {
  const id = slug(path.parse(name).name);
  const ov = overrides[name] ?? {};
  let exif = {};
  try { exif = (await exifr.parse(file)) ?? {}; } catch { /* mp4 geralmente sem EXIF */ }
  let taken = ov.date ?? toISO(exif.CreateDate);
  if (!taken) {
    try {
      const ct = execFileSync('ffprobe', ['-v', 'quiet', '-show_entries', 'format_tags=creation_time', '-of', 'default=nw=1:nk=1', file]).toString().trim();
      if (ct) taken = ct.slice(0, 19);
    } catch { /* ignore */ }
  }
  const common = ['-y', '-i', file, '-an', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-g', '15', '-keyint_min', '15', '-sc_threshold', '0'];
  const desktop = path.join(OUT_VID, `${id}.mp4`);
  const mobile = path.join(OUT_VID, `${id}-mobile.mp4`);
  const poster = path.join(OUT_VID, `${id}-poster.webp`);
  execFileSync('ffmpeg', [...common, '-vf', "scale='min(1920,iw)':-2,fps=30", '-crf', '22', desktop], { stdio: 'ignore' });
  // mobile: vertical-friendly, keyframe a cada 5 frames → scrub liso no iOS
  execFileSync('ffmpeg', ['-y', '-i', file, '-an', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'main', '-g', '5', '-keyint_min', '5', '-sc_threshold', '0', '-vf', "scale='min(720,iw)':-2,fps=24", '-crf', '26', mobile], { stdio: 'ignore' });
  execFileSync('ffmpeg', ['-y', '-ss', '0.5', '-i', file, '-frames:v', '1', '-vf', "scale='min(1280,iw)':-2", poster], { stdio: 'ignore' });
  return {
    id, type: 'video', takenAt: taken,
    src: `/media/video/${id}.mp4`, mobile: `/media/video/${id}-mobile.mp4`, poster: `/media/video/${id}-poster.webp`,
    caption: ov.caption ?? null,
  };
}

/* ---------------- main ---------------- */
await fs.mkdir(OUT_IMG, { recursive: true });
await fs.mkdir(OUT_VID, { recursive: true });
await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
const overrides = await readJSON(OVERRIDES_FILE, {});
const files = await listFiles();
console.log(`📁 ${files.length} arquivos encontrados`);

const photos = [];
const videos = [];
for (const f of files) {
  if (IMG_EXT.has(f.ext)) {
    process.stdout.write(`  🖼  ${f.name} … `);
    const p = await processPhoto(f, overrides);
    console.log(`${p.takenAt ?? 'sem data'} · ${p.place}`);
    photos.push(p);
  } else if (hasFfmpeg()) {
    process.stdout.write(`  🎞  ${f.name} … `);
    videos.push(await processVideo(f, overrides));
    console.log('ok');
  } else {
    console.warn(`  ⚠ ffmpeg ausente — vídeo ignorado: ${f.name}`);
  }
}

const byDate = (a, b) => (a.takenAt ?? '9999').localeCompare(b.takenAt ?? '9999');
photos.sort(byDate);
videos.sort(byDate);

await fs.writeFile(
  DATA_FILE,
  JSON.stringify({ generatedAt: new Date().toISOString(), photos: photos.filter((p) => !p.hidden), videos }, null, 2),
);
console.log(`✅ ${photos.length} fotos · ${videos.length} vídeos → src/data/memories.json`);
