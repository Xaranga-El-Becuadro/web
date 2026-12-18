import {
  ampliarYFundir,
  estadoDelDiaFundido,
  type Bloque,
  type EstadoDisponibilidad,
} from './horarios.ts';
import { diasDelMes } from './zona-horaria.ts';

export type { Bloque, EstadoDisponibilidad };

export interface DiaDisponibilidad {
  fecha: string;
  estado: EstadoDisponibilidad;
}

/**
 * Estado de cada día de `mes` (`AAAA-MM`) a partir de los bloques ocupados, en `Europe/Madrid`.
 * Usa el mismo cálculo que las horas de inicio: un día es `parcial` solo si alguna hora vale
 * para la actuación mínima.
 */
export function calcularMes(mes: string, bloques: Bloque[]): DiaDisponibilidad[] {
  const fundidos = ampliarYFundir(bloques);
  return diasDelMes(mes).map((fecha) => ({ fecha, estado: estadoDelDiaFundido(fecha, fundidos) }));
}
