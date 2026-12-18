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
  {
    id: 'video-bella-mix',
    tipo: 'video',
    idYoutube: '0c8foN5CL0s',
    claveTitulo: 'galeria.videoBellaMix',
  },
  { id: 'actuacion-03', tipo: 'imagen', claveAlt: 'galeria.fotos.actuacion03' },
  {
    id: 'video-tiktok-01',
    tipo: 'video',
    plataforma: 'tiktok',
    idTiktok: '7713383469057035523',
    miniatura: '/images/galeria/miniaturas/tiktok-01.webp',
    claveTitulo: 'galeria.videoTiktok01',
  },
  { id: 'actuacion-04', tipo: 'imagen', claveAlt: 'galeria.fotos.actuacion04' },
  {
    id: 'video-tiktok-02',
    tipo: 'video',
    plataforma: 'tiktok',
    idTiktok: '7691439480070294806',
    miniatura: '/images/galeria/miniaturas/tiktok-02.webp',
    claveTitulo: 'galeria.videoTiktok02',
  },
] as const satisfies readonly ElementoGaleria[];
