import { ElementoGaleria } from './galeria.model';

// El orden del array es el orden en la web: una foto y un vídeo alternados. Elementos
// provisionales: al tener la foto se añade `ruta: 'images/galeria/actuacion-0N.webp'` a su
// entrada, y al tener el vídeo, su `idYoutube`.
export const ELEMENTOS_GALERIA = [
  { id: 'actuacion-01', tipo: 'imagen', claveAlt: 'galeria.fotos.actuacion01' },
  {
    id: 'video-cullera-2',
    tipo: 'video',
    idYoutube: 'k0BMZufJfhw',
    claveTitulo: 'galeria.videoConcurso',
  },
  { id: 'actuacion-02', tipo: 'imagen', claveAlt: 'galeria.fotos.actuacion02' },
  { id: 'video-02', tipo: 'video', claveTitulo: 'galeria.videoActuacion02' },
  { id: 'actuacion-03', tipo: 'imagen', claveAlt: 'galeria.fotos.actuacion03' },
  { id: 'video-03', tipo: 'video', claveTitulo: 'galeria.videoActuacion03' },
  { id: 'actuacion-04', tipo: 'imagen', claveAlt: 'galeria.fotos.actuacion04' },
  { id: 'video-04', tipo: 'video', claveTitulo: 'galeria.videoActuacion04' },
] as const satisfies readonly ElementoGaleria[];
