import { Proporcion } from '@shared/ui/multimedia.model';

export type FiltroGaleria = 'todo' | 'imagen' | 'video';

export interface ImagenGaleria {
  readonly id: string;
  readonly tipo: 'imagen';
  /** Ruta de la foto. Sin ella se muestra el placeholder y la imagen no se puede ampliar. */
  readonly ruta?: string;
  readonly claveAlt: string;
  readonly proporcion?: Proporcion;
}

export interface VideoGaleria {
  readonly id: string;
  readonly tipo: 'video';
  /** Id de YouTube de 11 caracteres. Sin él se muestra el placeholder de vídeo. */
  readonly idYoutube?: string;
  readonly claveTitulo: string;
  readonly proporcion?: Proporcion;
}

export type ElementoGaleria = ImagenGaleria | VideoGaleria;
