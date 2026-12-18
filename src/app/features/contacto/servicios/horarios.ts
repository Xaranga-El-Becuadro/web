import { HttpClient } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { catchError, from, map, Observable, of, startWith, timeout } from 'rxjs';
import { REGLAS_CLIENTE } from '@core/config/disponibilidad.reglas';
import { CargadorMockHorarios } from '../disponibilidad.model';
import { CONFIG_DISPONIBILIDAD, ESPERA_MAXIMA_MS } from './disponibilidad';
import { CARGADOR_MOCK_HORARIOS_ORIGEN } from './horarios.origen';

/** Cargador de los datos de prueba de las horas: solo existe en `development`. */
export const CARGADOR_MOCK_HORARIOS = new InjectionToken<CargadorMockHorarios | null>(
  'CARGADOR_MOCK_HORARIOS',
  { providedIn: 'root', factory: () => CARGADOR_MOCK_HORARIOS_ORIGEN },
);

export interface ResultadoHorarios {
  readonly estado: 'cargando' | 'error' | 'listo';
  /** Horas `HH:mm` de inicio; vacío salvo en `listo`. */
  readonly horas: readonly string[];
}

const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const CLAVES = ['duracion', 'fecha', 'horariosDisponibles'];

/** Horas de la respuesta si es exactamente lo pedido; `null` en cualquier otro caso. */
function validar(fecha: string, duracionMin: number, cuerpo: unknown): readonly string[] | null {
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    return null;
  }
  if (Object.keys(cuerpo).sort().join() !== CLAVES.join()) {
    return null;
  }
  const recibido = cuerpo as { fecha: unknown; duracion: unknown; horariosDisponibles: unknown };
  if (recibido.fecha !== fecha || recibido.duracion !== duracionMin) {
    return null;
  }
  const horas = recibido.horariosDisponibles;
  if (!Array.isArray(horas)) {
    return null;
  }
  let anterior = '';
  for (const hora of horas as unknown[]) {
    if (
      typeof hora !== 'string' ||
      !FORMATO_HORA.test(hora) ||
      Number(hora.slice(3)) % REGLAS_CLIENTE.pasoMin !== 0 ||
      hora <= anterior
    ) {
      return null;
    }
    anterior = hora;
  }
  return horas as string[];
}

/**
 * Horas de inicio disponibles de una fecha para una duración. Una petición por consulta: al darse
 * de baja el observable (`switchMap`) la petición en curso se cancela. No guarda nada.
 */
@Injectable({ providedIn: 'root' })
export class Horarios {
  private readonly http = inject(HttpClient);
  private readonly config = inject(CONFIG_DISPONIBILIDAD);
  private readonly cargadorMock = inject(CARGADOR_MOCK_HORARIOS);

  /** Emite `cargando` y después `listo` con las horas, o `error` si falla, tarda más de 8 s o la forma no es la esperada. */
  consultar(fecha: string, duracionMin: number): Observable<ResultadoHorarios> {
    return this.pedir(fecha, duracionMin).pipe(
      map((cuerpo): ResultadoHorarios => {
        const horas = validar(fecha, duracionMin, cuerpo);
        return horas ? { estado: 'listo', horas } : { estado: 'error', horas: [] };
      }),
      catchError(() => of<ResultadoHorarios>({ estado: 'error', horas: [] })),
      startWith<ResultadoHorarios>({ estado: 'cargando', horas: [] }),
    );
  }

  private pedir(fecha: string, duracionMin: number): Observable<unknown> {
    if (this.config.urlHorarios !== null) {
      return this.http
        .get<unknown>(this.config.urlHorarios, {
          params: { fecha, duracion: String(duracionMin) },
        })
        .pipe(timeout(ESPERA_MAXIMA_MS));
    }
    const cargador = this.cargadorMock;
    if (cargador === null) {
      return new Observable((suscriptor) => suscriptor.error(new Error('sin origen de datos')));
    }
    return from(cargador().then((modulo) => modulo.generarHorariosMock(fecha, duracionMin)));
  }
}
