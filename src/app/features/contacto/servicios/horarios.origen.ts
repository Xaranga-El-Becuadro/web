import { CargadorMockHorarios } from '../disponibilidad.model';

/**
 * Cargador de los datos de prueba de las horas. En producción es `null` y el mock no entra en el
 * bundle: en `development` Angular sustituye este fichero por `horarios.origen.desarrollo.ts`.
 */
export const CARGADOR_MOCK_HORARIOS_ORIGEN: CargadorMockHorarios | null = null;
