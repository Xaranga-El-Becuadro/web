import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { REGLAS_CLIENTE } from '@core/config/disponibilidad.reglas';
import { EstadoDisponibilidad } from './disponibilidad.model';

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const FORMATO_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MS_MINUTO = 60_000;

const dosCifras = (n: number): string => String(n).padStart(2, '0');

/** Día local en formato `AAAA-MM-DD`, sin pasar por UTC. */
export function hoyLocal(ahora: Date = new Date()): string {
  return `${ahora.getFullYear()}-${dosCifras(ahora.getMonth() + 1)}-${dosCifras(ahora.getDate())}`;
}

/** Texto obligatorio: se valida sobre el valor recortado. El vacío lo resuelve `requerido`. */
export function textoRequerido(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = typeof control.value === 'string' ? control.value : '';
    if (valor === '') {
      return { requerido: true };
    }
    const recortado = valor.trim();
    if (recortado === '') {
      return { soloEspacios: true };
    }
    if (recortado.length < min) {
      return { longitudMinima: { min } };
    }
    if (recortado.length > max) {
      return { longitudMaxima: { max } };
    }
    return null;
  };
}

function esFechaReal(fecha: string): boolean {
  const partes = FORMATO_FECHA.exec(fecha);
  if (!partes) {
    return false;
  }
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  if (mes < 1 || mes > 12 || dia < 1) {
    return false;
  }
  const bisiesto = (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
  const diasDelMes = [31, bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return dia <= diasDelMes[mes - 1];
}

/** Fecha `AAAA-MM-DD` real y no anterior a hoy. La comparación es de cadenas. */
export function fechaDesdeHoy(hoy: () => string = hoyLocal): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = typeof control.value === 'string' ? control.value : '';
    if (valor === '') {
      return null;
    }
    if (!esFechaReal(valor)) {
      return { fechaInvalida: true };
    }
    return valor < hoy() ? { fechaPasada: true } : null;
  };
}

/**
 * Una fecha que la disponibilidad da por `ocupado` no se puede enviar. `desconocido` (mes sin
 * cargar, cargando, con error o fuera de la ventana) nunca invalida: si el servicio falla, se puede contratar igualmente.
 */
export function fechaDisponible(
  estadoDe: (fecha: string) => EstadoDisponibilidad | 'desconocido',
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = typeof control.value === 'string' ? control.value : '';
    if (valor === '' || !esFechaReal(valor)) {
      return null;
    }
    return estadoDe(valor) === 'ocupado' ? { fechaOcupada: true } : null;
  };
}

/** El valor, si lo hay, debe ser uno de los ids. El vacío lo cubre `required`. */
export function opcionDe(ids: readonly string[]): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = control.value as unknown;
    if (valor === '' || valor === null || valor === undefined) {
      return null;
    }
    return typeof valor === 'string' && ids.includes(valor) ? null : { opcionInvalida: true };
  };
}

/**
 * Minutos totales de una duración en horas (vacío cuenta como 0) y minutos, o `null` si las horas
 * no son un entero no negativo.
 */
export function minutosDeDuracion(horas: unknown, minutos: number): number | null {
  const h = horas === null || horas === undefined || horas === '' ? 0 : horas;
  if (typeof h !== 'number' || !Number.isInteger(h) || h < 0) {
    return null;
  }
  return h * 60 + minutos;
}

/**
 * Duración (en el control de las horas, con los minutos de `minutos()`) entre la mínima y las 24 h,
 * múltiplo del paso. Más de 24 h es `duracionExcesiva`, que se consulta por WhatsApp.
 */
export function duracionValida(minutos: () => number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const total = minutosDeDuracion(control.value, minutos());
    if (total === null) {
      return { duracionInvalida: true };
    }
    if (total > REGLAS_CLIENTE.duracionMaximaMin) {
      return { duracionExcesiva: true };
    }
    if (total < REGLAS_CLIENTE.duracionMinimaMin || total % REGLAS_CLIENTE.pasoMin !== 0) {
      return { duracionInvalida: true };
    }
    return null;
  };
}

/** De dónde sale la comprobación de la hora de inicio. */
export type ContextoHora =
  /** Aún no hay horas que comprobar: sin fecha o duración válidas, o cargando. */
  | { readonly modo: 'pendiente' }
  /** La API respondió: solo valen las horas de la lista. */
  | { readonly modo: 'lista'; readonly horas: readonly string[] }
  /** Sin poder comprobar: vale cualquier hora con formato, y hoy no antes de `ahora` más la antelación. */
  | { readonly modo: 'manual'; readonly hoy: boolean; readonly ahora: Date };

/** Hora de inicio obligatoria que además debe estar disponible según el contexto. */
export function horaDisponible(contexto: () => ContextoHora): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = typeof control.value === 'string' ? control.value : '';
    if (valor === '') {
      return { requerido: true };
    }
    const actual = contexto();
    if (actual.modo === 'pendiente') {
      return { horaNoDisponible: true };
    }
    if (actual.modo === 'lista') {
      return actual.horas.includes(valor) ? null : { horaNoDisponible: true };
    }
    const partes = FORMATO_HORA.exec(valor);
    if (!partes) {
      return { horaInvalida: true };
    }
    if (actual.hoy) {
      const { ahora } = actual;
      const msAhora =
        ((ahora.getHours() * 60 + ahora.getMinutes()) * 60 + ahora.getSeconds()) * 1000 +
        ahora.getMilliseconds();
      const msHora = (Number(partes[1]) * 60 + Number(partes[2])) * MS_MINUTO;
      if (msHora < msAhora + REGLAS_CLIENTE.antelacionMin * MS_MINUTO) {
        return { horaPasada: true };
      }
    }
    return null;
  };
}
