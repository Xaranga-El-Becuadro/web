const MS_MINUTO = 60_000;

const MARGEN_MIN = 60;
const TRANSPORTE_MIN = 30;

/** Reglas de negocio de la disponibilidad. Cada valor se cambia por separado. */
export const REGLAS = {
  /** Duración mínima de una actuación vendible (min). */
  duracionMinimaMin: 30,
  /** Separación entre horas de inicio (min). */
  pasoMin: 10,
  /** Duración máxima que se calcula automáticamente (min). */
  duracionMaximaMin: 1440,
  /** Margen que se deja a cada lado de una actuación (min). */
  margenMin: MARGEN_MIN,
  /** Tiempo de transporte entre actuaciones (min). */
  transporteMin: TRANSPORTE_MIN,
  /** Separación total por lado: margen más transporte (min). */
  separacionMin: MARGEN_MIN + TRANSPORTE_MIN,
  /** Antelación mínima sobre la hora actual, solo para hoy (min). */
  antelacionMin: 360,
  /** Meses por delante de hoy en los que se puede elegir fecha. */
  mesesFuturos: 12,
} as const;

export const MS_DURACION_MINIMA = REGLAS.duracionMinimaMin * MS_MINUTO;
export const MS_PASO = REGLAS.pasoMin * MS_MINUTO;
export const MS_DURACION_MAXIMA = REGLAS.duracionMaximaMin * MS_MINUTO;
export const MS_SEPARACION = REGLAS.separacionMin * MS_MINUTO;
export const MS_ANTELACION = REGLAS.antelacionMin * MS_MINUTO;
