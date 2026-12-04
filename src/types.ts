export type Photo = {
  id: string;
  type: 'photo';
  src: string;
  thumb: string;
  lqip: string;
  width: number;
  height: number;
  color: string;
  takenAt: string | null;
  gps: { lat: number; lon: number } | null;
  place: string;
  hasPlace: boolean;
  caption: string | null;
  featured: boolean;
  camera: string | null;
};

export type Video = {
  id: string;
  type: 'video';
  takenAt: string | null;
  src: string;
  mobile: string;
  poster: string;
  caption: string | null;
};

export type Memories = { generatedAt: string; photos: Photo[]; videos: Video[] };
