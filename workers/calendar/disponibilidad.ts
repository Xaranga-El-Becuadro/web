import {
  diasDelMes,
  fechaLocal,
  inicioDelDia,
  minutosDelDia,
  MS_MINUTO,
  sumarDias,
} from './zona-horaria.ts';

export type EstadoDisponibilidad = 'disponible' | 'parcial' | 'ocupado';

export interface Bloque {
  /** Instante de inicio en ms (inclusivo). */
  inicio: number;
  /** Instante de fin en ms (exclusivo). */
  fin: number;
}

export interface DiaDisponibilidad {
  fecha: string;
  estado: EstadoDisponibilidad;
}

/** Duración mínima de una actuación vendible. */
export const ACTUACION_MINIMA_MS = 30 * MS_MINUTO;
/** Margen que se deja a cada lado de cada ocupación. */
export const MARGEN_MS = 60 * MS_MINUTO;
/** Minuto del día (06:00) a partir del cual el fin de una actuación bloquea también ese día. */
export const CORTE_MADRUGADA_MIN = 6 * 60;

type Tramo = [inicio: number, fin: number];

interface OcupacionDia {
  completo: boolean;
  tramos: Tramo[];
}

function pasaDelCorte(fin: number): boolean {
  const minutos = minutosDelDia(fin);
  return (
    minutos > CORTE_MADRUGADA_MIN || (minutos === CORTE_MADRUGADA_MIN && fin % MS_MINUTO !== 0)
  );
}

function estadoDelDia(fecha: string, ocupacion: OcupacionDia | undefined): EstadoDisponibilidad {
  if (!ocupacion) return 'disponible';
  if (ocupacion.completo) return 'ocupado';
  if (ocupacion.tramos.length === 0) return 'disponible';

  const inicioDia = inicioDelDia(fecha);
  const finDia = inicioDelDia(sumarDias(fecha, 1));
  const ampliados = ocupacion.tramos
    .map(([ini, fin]): Tramo => [
      Math.max(inicioDia, ini - MARGEN_MS),
      Math.min(finDia, fin + MARGEN_MS),
    ])
    .sort((a, b) => a[0] - b[0]);

  let libreDesde = inicioDia;
  let mayorHueco = 0;
  for (const [ini, fin] of ampliados) {
    mayorHueco = Math.max(mayorHueco, ini - libreDesde);
    libreDesde = Math.max(libreDesde, fin);
  }
  mayorHueco = Math.max(mayorHueco, finDia - libreDesde);

  return mayorHueco >= ACTUACION_MINIMA_MS ? 'parcial' : 'ocupado';
}

/**
 * Estado de cada día de `mes` (`AAAA-MM`) a partir de los bloques ocupados, en `Europe/Madrid`.
 * Los bloques que empiezan antes del mes o acaban después se tratan igual: solo cuentan su día de inicio y de fin.
 */
export function calcularMes(mes: string, bloques: Bloque[]): DiaDisponibilidad[] {
  const dias = diasDelMes(mes);
  const primero = dias[0];
  const ultimo = dias[dias.length - 1];
  const ocupaciones = new Map<string, OcupacionDia>();

  const dia = (fecha: string): OcupacionDia | null => {
    if (fecha < primero || fecha > ultimo) return null;
    let ocupacion = ocupaciones.get(fecha);
    if (!ocupacion) {
      ocupacion = { completo: false, tramos: [] };
      ocupaciones.set(fecha, ocupacion);
    }
    return ocupacion;
  };

  for (const { inicio, fin } of bloques) {
    if (!(inicio < fin)) continue;

    const diaInicio = fechaLocal(inicio);
    // Un fin exacto a las 00:00 pertenece al día anterior.
    const finEnMedianoche = minutosDelDia(fin) === 0 && fin % MS_MINUTO === 0;
    const diaFin = fechaLocal(finEnMedianoche ? fin - 1 : fin);

    if (diaInicio === diaFin) {
      dia(diaInicio)?.tramos.push([inicio, fin]);
      continue;
    }

    dia(diaInicio)?.tramos.push([inicio, inicioDelDia(sumarDias(diaInicio, 1))]);

    const desde = diaInicio < primero ? primero : sumarDias(diaInicio, 1);
    const hasta = diaFin > ultimo ? sumarDias(ultimo, 1) : diaFin;
    for (let fecha = desde; fecha < hasta; fecha = sumarDias(fecha, 1)) {
      const ocupacion = dia(fecha);
      if (ocupacion) ocupacion.completo = true;
    }

    // Acabar a las 24:00 del día de fin es acabar pasadas las 06:00 de ese día.
    if (finEnMedianoche || pasaDelCorte(fin)) {
      const ocupacion = dia(diaFin);
      if (ocupacion) ocupacion.completo = true;
    }
  }

  return dias.map((fecha) => ({ fecha, estado: estadoDelDia(fecha, ocupaciones.get(fecha)) }));
}
