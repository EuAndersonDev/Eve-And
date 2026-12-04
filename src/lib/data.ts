import raw from '../data/memories.json';
import type { Memories, Photo } from '../types';

export const memories = raw as unknown as Memories;
export const photos: Photo[] = memories.photos;
export const featured: Photo[] = (() => {
  const f = photos.filter((p) => p.featured);
  return f.length >= 3 ? f : photos.slice(0, 7);
})();
