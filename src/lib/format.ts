const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTHS_SHORT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

/** "2026-10-12T14:18:41" → partes, sem conversão de fuso (horário da câmera). */
export function parts(iso: string | null) {
  if (!iso) return null;
  const m = iso.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], h: m[4], mi: m[5] };
}

export function stampDate(iso: string | null) {
  const p = parts(iso);
  if (!p) return 'DATA DESCONHECIDA';
  return `${String(p.d).padStart(2, '0')} ${MONTHS_SHORT[p.mo - 1]} ${p.y} · ${p.h}:${p.mi}`;
}

export function longDate(iso: string | null) {
  const p = parts(iso);
  if (!p) return 'Algum dia bonito';
  return `${p.d} de ${MONTHS[p.mo - 1]} de ${p.y}`;
}

export function monthLabel(iso: string | null) {
  const p = parts(iso);
  if (!p) return 'Sem data';
  return `${MONTHS[p.mo - 1]} ${p.y}`;
}

export function coords(gps: { lat: number; lon: number } | null) {
  if (!gps) return null;
  const f = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`;
  return `${f(gps.lat, 'N', 'S')} · ${f(gps.lon, 'L', 'O')}`;
}
