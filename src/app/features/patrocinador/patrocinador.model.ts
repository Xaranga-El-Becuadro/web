export interface Patrocinador {
  readonly id: string;
  readonly nombre: string;
  /** Ruta del logotipo bajo `public/images/patrocinadores/`. */
  readonly logo: string | null;
  readonly url: string | null;
}
