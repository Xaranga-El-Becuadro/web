import { CargadorMock } from '../disponibilidad.model';

/**
 * Cargador de los datos de prueba. En producción es `null` y el mock no entra en el bundle: en
 * `development` Angular sustituye este fichero por `disponibilidad.origen.desarrollo.ts`.
 */
export const CARGADOR_MOCK: CargadorMock | null = null;
