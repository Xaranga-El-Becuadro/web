/** Sustituye a `disponibilidad.config.ts` en `development`: sin URL, el servicio usa datos de prueba. */
export const DISPONIBILIDAD_CONFIG: {
  readonly url: string | null;
  readonly mesesFuturos: number;
} = {
  url: null,
  mesesFuturos: 12,
};
