import { REGLAS_CLIENTE } from '@core/config/disponibilidad.reglas';
import { FRANJAS } from './contacto.data';
import { GrupoHoras } from './contacto.model';

const ZONA = 'Europe/Madrid';
const MS_MINUTO = 60_000;
const MS_HORA = 60 * MS_MINUTO;
/** Último inicio posible de un día, en minutos desde las 00:00. */
const ULTIMO_INICIO_MIN = 23 * 60 + 50;

const formatoMadrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONA,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

interface Pared {
  readonly fecha: string;
  readonly hora: string;
  /** Hora de pared como si fuera UTC, en ms. */
  readonly comoUtc: number;
}

/** Fecha y hora de pared de un instante en `Europe/Madrid`. */
function paredDe(instante: number): Pared {
  const p: Record<string, string> = {};
  for (const { type, value } of formatoMadrid.formatToParts(instante)) {
    if (type !== 'literal') p[type] = value;
  }
  return {
    fecha: `${p['year']}-${p['month']}-${p['day']}`,
    hora: `${p['hour']}:${p['minute']}`,
    comoUtc: Date.UTC(
      Number(p['year']),
      Number(p['month']) - 1,
      Number(p['day']),
      Number(p['hour']),
      Number(p['minute']),
    ),
  };
}

/**
 * Instante de una hora de pared de Madrid. En octubre, con una hora repetida, toma la primera
 * (horario de verano); en marzo, con una hora inexistente, la lleva a la hora real siguiente.
 */
function instanteDe(fecha: string, hora: string): number {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const [h, m] = hora.split(':').map(Number);
  const pared = Date.UTC(anio, mes - 1, dia, h, m);
  for (const desfase of [2 * MS_HORA, MS_HORA]) {
    const instante = pared - desfase;
    if (paredDe(instante).comoUtc === pared) return instante;
  }
  return pared - MS_HORA;
}

/**
 * Fin de una actuación que empieza en `fecha` a `hora` (Madrid) y dura `minutos` en tiempo real,
 * también en los días de cambio de hora.
 */
export function finDeActuacion(
  fecha: string,
  hora: string,
  minutos: number,
): { fecha: string; hora: string } {
  const fin = paredDe(instanteDe(fecha, hora) + minutos * MS_MINUTO);
  return { fecha: fin.fecha, hora: fin.hora };
}

/** Reparte las horas en Madrugada, Mañana, Tarde y Noche, sin las franjas vacías. */
export function agruparHoras(horas: readonly string[]): GrupoHoras[] {
  const grupos: GrupoHoras[] = [];
  FRANJAS.forEach((franja, i) => {
    const siguiente = FRANJAS[i + 1]?.desde ?? '24:00';
    const delGrupo = horas.filter((hora) => hora >= franja.desde && hora < siguiente);
    if (delGrupo.length > 0) grupos.push({ franja: franja.id, horas: delGrupo });
  });
  return grupos;
}

/** «2 h 30 min», «3 h» o «45 min». */
export function formatearDuracion(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return [horas > 0 ? `${horas} h` : '', resto > 0 ? `${resto} min` : ''].filter(Boolean).join(' ');
}

/**
 * `true` cuando hoy ya no quedan inicios: `ahora` más la antelación pasa del último inicio del día
 * (las 23:50). Con 6 h de antelación, a partir de las 17:51.
 */
export function sinInicioHoy(ahora: Date): boolean {
  const msDelDia =
    ((ahora.getHours() * 60 + ahora.getMinutes()) * 60 + ahora.getSeconds()) * 1000 +
    ahora.getMilliseconds();
  return msDelDia + REGLAS_CLIENTE.antelacionMin * MS_MINUTO > ULTIMO_INICIO_MIN * MS_MINUTO;
}
