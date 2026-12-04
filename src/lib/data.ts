import type { Memories, Photo } from '../types';

// memories.json é gerado por `npm run media` e fica fora do git enquanto o repo for público.
// import.meta.glob não quebra o build se o arquivo não existir.
const found = import.meta.glob<{ default: Memories }>('../data/memories.json', { eager: true });
const empty: Memories = { generatedAt: '', photos: [], videos: [] };

export const memories: Memories = Object.values(found)[0]?.default ?? empty;
export const photos: Photo[] = memories.photos;
export const featured: Photo[] = (() => {
  const f = photos.filter((p) => p.featured);
  return f.length >= 3 ? f : photos.slice(0, 7);
})();
