import { HttpClient } from '@angular/common/http';
import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { from, Observable, timeout } from 'rxjs';
import { DISPONIBILIDAD_CONFIG } from '@core/config/disponibilidad.config';
import {
  CargadorMock,
  ConfigDisponibilidad,
  EstadoDisponibilidad,
  EstadoMes,
} from '../disponibilidad.model';
import { hoyLocal } from '../contacto.validadores';
import { CARGADOR_MOCK } from './disponibilidad.origen';

/** Configuración del servicio. Un test puede sustituirla sin tocar `DISPONIBILIDAD_CONFIG`. */
export const CONFIG_DISPONIBILIDAD = new InjectionToken<ConfigDisponibilidad>(
  'CONFIG_DISPONIBILIDAD',
  { providedIn: 'root', factory: () => DISPONIBILIDAD_CONFIG },
);

/** Cargador de los datos de prueba: solo existe en `development`. */
export const CARGADOR_MOCK_DISPONIBILIDAD = new InjectionToken<CargadorMock | null>(
  'CARGADOR_MOCK_DISPONIBILIDAD',
  { providedIn: 'root', factory: () => CARGADOR_MOCK },
);

/** Tiempo máximo de espera de la API antes de contar la petición como error. */
export const ESPERA_MAXIMA_MS = 8000;

const FORMATO_MES = /^(\d{4})-(0[1-9]|1[0-2])$/;
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ESTADOS: readonly EstadoDisponibilidad[] = ['disponible', 'parcial', 'ocupado'];

/** Mes `AAAA-MM` de una fecha `AAAA-MM-DD`. */
export function mesDeFecha(fecha: string): string {
  return fecha.slice(0, 7);
}

/** Mes `AAAA-MM` desplazado `n` meses. */
export function sumarMeses(mes: string, n: number): string {
  const [anio, numero] = mes.split('-').map(Number);
  const indice = anio * 12 + (numero - 1) + n;
  return `${Math.floor(indice / 12)}-${String((indice % 12) + 1).padStart(2, '0')}`;
}

function esEstado(valor: unknown): valor is EstadoDisponibilidad {
  return ESTADOS.includes(valor as EstadoDisponibilidad);
}

/** Estado de cada fecha del mes pedido, o `null` si la respuesta no es exactamente lo esperado. */
function validar(mes: string, cuerpo: unknown): ReadonlyMap<string, EstadoDisponibilidad> | null {
  if (typeof cuerpo !== 'object' || cuerpo === null) {
    return null;
  }
  const { mes: mesRecibido, dias } = cuerpo as { mes?: unknown; dias?: unknown };
  if (mesRecibido !== mes || !Array.isArray(dias) || dias.length === 0) {
    return null;
  }
  const estados = new Map<string, EstadoDisponibilidad>();
  for (const dia of dias as unknown[]) {
    if (typeof dia !== 'object' || dia === null) {
      return null;
    }
    const { fecha, estado } = dia as { fecha?: unknown; estado?: unknown };
    if (
      typeof fecha !== 'string' ||
      !FORMATO_FECHA.test(fecha) ||
      mesDeFecha(fecha) !== mes ||
      !esEstado(estado) ||
      estados.has(fecha)
    ) {
      return null;
    }
    estados.set(fecha, estado);
  }
  return estados;
}

/**
 * Disponibilidad por mes. Una petición por mes: un mes cargando o cargado no se repite y uno
 * fallido se puede reintentar. Nada se pide hasta que alguien llama a `cargar`.
 */
@Injectable({ providedIn: 'root' })
export class Disponibilidad {
  private readonly http = inject(HttpClient);
  private readonly config = inject(CONFIG_DISPONIBILIDAD);
  private readonly cargadorMock = inject(CARGADOR_MOCK_DISPONIBILIDAD);

  private readonly estados = signal<ReadonlyMap<string, EstadoMes>>(new Map());

  /** Situación de cada mes pedido. */
  readonly meses = this.estados.asReadonly();

  /** `true` si el mes `AAAA-MM` está entre el actual y los meses futuros permitidos. */
  mesEnVentana(mes: string): boolean {
    if (!FORMATO_MES.test(mes)) {
      return false;
    }
    const actual = mesDeFecha(hoyLocal());
    return mes >= actual && mes <= sumarMeses(actual, this.config.mesesFuturos);
  }

  /** Pide el mes si está en la ventana y no está ya cargando ni cargado; tras un error, lo reintenta. */
  cargar(mes: string): void {
    if (!this.mesEnVentana(mes)) {
      return;
    }
    const tipo = this.estados().get(mes)?.tipo;
    if (tipo === 'cargando' || tipo === 'listo') {
      return;
    }
    this.fijar(mes, { tipo: 'cargando' });
    this.pedir(mes).subscribe({
      next: (cuerpo) => {
        const dias = validar(mes, cuerpo);
        this.fijar(mes, dias ? { tipo: 'listo', dias } : { tipo: 'error' });
      },
      error: () => this.fijar(mes, { tipo: 'error' }),
    });
  }

  /** Estado de una fecha `AAAA-MM-DD`; `desconocido` si su mes no está cargado o falló. */
  estadoDeFecha(fecha: string): EstadoDisponibilidad | 'desconocido' {
    const mes = this.estados().get(mesDeFecha(fecha));
    return (mes?.tipo === 'listo' ? mes.dias.get(fecha) : undefined) ?? 'desconocido';
  }

  private pedir(mes: string): Observable<unknown> {
    if (this.config.url !== null) {
      return this.http
        .get<unknown>(this.config.url, { params: { mes } })
        .pipe(timeout(ESPERA_MAXIMA_MS));
    }
    const cargador = this.cargadorMock;
    if (cargador === null) {
      return new Observable((suscriptor) => suscriptor.error(new Error('sin origen de datos')));
    }
    return from(cargador().then((modulo) => modulo.generarDisponibilidadMock(mes)));
  }

  private fijar(mes: string, estado: EstadoMes): void {
    this.estados.update((actual) => new Map(actual).set(mes, estado));
  }
}
