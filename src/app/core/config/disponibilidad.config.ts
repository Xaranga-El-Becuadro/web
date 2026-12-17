/**
 * Configuración de la API de disponibilidad. En `development` Angular sustituye este fichero por
 * `disponibilidad.config.desarrollo.ts` (sin URL, para usar datos de prueba). Las dos versiones
 * declaran el tipo en línea para no importarse a sí mismas.
 */
export const DISPONIBILIDAD_CONFIG: {
  readonly url: string | null;
  readonly mesesFuturos: number;
} = {
  url: 'https://api.xarangaelbecuadro.com/disponibilidad',
  mesesFuturos: 12,
};
