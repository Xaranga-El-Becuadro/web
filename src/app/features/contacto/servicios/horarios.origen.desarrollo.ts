import { CargadorMockHorarios } from '../disponibilidad.model';

/**
 * Sustituye a `horarios.origen.ts` en `development`: carga los datos de prueba bajo demanda.
 * Con `?disponibilidad=error` en la URL simula un fallo de la API, para probar el modo manual.
 */
export const CARGADOR_MOCK_HORARIOS_ORIGEN: CargadorMockHorarios | null = async () => {
  if (new URLSearchParams(globalThis.location?.search).get('disponibilidad') === 'error') {
    throw new Error('Fallo simulado de los horarios');
  }
  return import('./horarios.mock');
};
