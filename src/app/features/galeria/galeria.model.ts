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
  /** Plataforma del vídeo; sin indicarla es YouTube. */
  readonly plataforma?: 'youtube' | 'tiktok';
  /** Id de YouTube de 11 caracteres. Sin él se muestra el placeholder de vídeo. */
  readonly idYoutube?: string;
  /** Id numérico de TikTok (`plataforma: 'tiktok'`). Sin él se muestra el placeholder de vídeo. */
  readonly idTiktok?: string;
  /** Portada local del vídeo; en TikTok es la única, y en YouTube sustituye a la de YouTube. */
  readonly miniatura?: string;
  readonly claveTitulo: string;
  readonly proporcion?: Proporcion;
}

export type ElementoGaleria = ImagenGaleria | VideoGaleria;
