import { CargadorMock } from '../disponibilidad.model';

/**
 * Sustituye a `disponibilidad.origen.ts` en `development`: carga los datos de prueba bajo demanda.
 * Con `?disponibilidad=error` en la URL simula un fallo de la API, para probar el calendario sin ella.
 */
export const CARGADOR_MOCK: CargadorMock | null = async () => {
  if (new URLSearchParams(globalThis.location?.search).get('disponibilidad') === 'error') {
    throw new Error('Fallo simulado de la disponibilidad');
  }
  return import('./disponibilidad.mock');
};
