import { ElementoGaleria } from './galeria.model';

// Elementos provisionales: se sustituirán por fotografías y vídeos reales.
export const ELEMENTOS_GALERIA = [
  { id: 'imagen-1', tipo: 'imagen', origen: null, claveDescripcion: 'galeria.imagenPendiente' },
  { id: 'imagen-2', tipo: 'imagen', origen: null, claveDescripcion: 'galeria.imagenPendiente' },
  { id: 'video-1', tipo: 'video', origen: null, claveDescripcion: 'galeria.videoPendiente' },
] as const satisfies readonly ElementoGaleria[];
