/**
 * Copia mínima de las reglas del Worker `web-calendar` (`workers/calendar/reglas.ts`), que es quien
 * manda: Angular no puede importar de `/workers`. Un test del Worker (`reglas.spec.ts`) lee este
 * fichero como texto y falla si algún valor difiere. Sin imports, para que el test lo pueda leer.
 */
export const REGLAS_CLIENTE = {
  /** Separación entre horas de inicio (min). */
  pasoMin: 10,
  /** Duración mínima de una actuación (min). */
  duracionMinimaMin: 30,
  /** Duración máxima que se calcula automáticamente (min). */
  duracionMaximaMin: 1440,
  /** Antelación mínima sobre la hora actual, solo para hoy (min). */
  antelacionMin: 360,
} as const;
