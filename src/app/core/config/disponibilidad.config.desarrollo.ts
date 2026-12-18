/** Sustituye a `disponibilidad.config.ts` en `development`: sin URL, el servicio usa datos de prueba. */
export const DISPONIBILIDAD_CONFIG: {
  readonly url: string | null;
  readonly urlHorarios: string | null;
  readonly mesesFuturos: number;
} = {
  url: null,
  urlHorarios: null,
  mesesFuturos: 12,
};

export { REGLAS_CLIENTE } from './disponibilidad.reglas';
