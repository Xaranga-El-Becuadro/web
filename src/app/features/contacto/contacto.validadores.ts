import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { EstadoDisponibilidad } from './disponibilidad.model';

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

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
