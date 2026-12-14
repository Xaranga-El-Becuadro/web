export type TipoElementoGaleria = 'imagen' | 'video';

export interface ElementoGaleria {
  readonly id: string;
  readonly tipo: TipoElementoGaleria;
  /** Ruta del recurso. `null` mientras solo exista el placeholder. */
  readonly origen: string | null;
  readonly claveDescripcion: string;
}
