export const ZONA = 'Europe/Madrid';

export const MS_MINUTO = 60_000;
export const MS_HORA = 60 * MS_MINUTO;

const formato = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONA,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

interface Partes {
  anio: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
  segundo: number;
}

function partes(instante: number): Partes {
  const p: Record<string, number> = {};
  for (const { type, value } of formato.formatToParts(instante)) {
    if (type !== 'literal') p[type] = Number(value);
  }
  return {
    anio: p['year'],
    mes: p['month'],
    dia: p['day'],
    hora: p['hour'],
    minuto: p['minute'],
    segundo: p['second'],
  };
}

function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

/** Diferencia en ms entre la hora de pared de Madrid y UTC en ese instante. */
function desfase(instante: number): number {
  const p = partes(instante);
  const pared = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo);
  return pared - Math.floor(instante / 1000) * 1000;
}

/** Fecha `AAAA-MM-DD` de un instante, en `Europe/Madrid`. */
export function fechaLocal(instante: number): string {
  const p = partes(instante);
  return `${p.anio}-${dosCifras(p.mes)}-${dosCifras(p.dia)}`;
}

/** Minutos transcurridos desde las 00:00 locales hasta el instante. */
export function minutosDelDia(instante: number): number {
  const p = partes(instante);
  return p.hora * 60 + p.minuto;
}

/** Instante (ms) de las 00:00 de Madrid de una fecha `AAAA-MM-DD`. */
export function inicioDelDia(fecha: string): number {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const medianocheUtc = Date.UTC(anio, mes - 1, dia);
  // Los cambios de hora ocurren a las 01:00 UTC: a las 00:00 UTC el desfase es el de la medianoche local.
  return medianocheUtc - desfase(medianocheUtc);
}

/** Fecha `AAAA-MM-DD` desplazada `n` días, sin sumar 24 h a un instante. */
export function sumarDias(fecha: string, n: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const d = new Date(Date.UTC(anio, mes - 1, dia + n));
  return `${d.getUTCFullYear()}-${dosCifras(d.getUTCMonth() + 1)}-${dosCifras(d.getUTCDate())}`;
}

/** Duración en ms del día local (23, 24 o 25 horas). */
export function duracionDelDia(fecha: string): number {
  return inicioDelDia(sumarDias(fecha, 1)) - inicioDelDia(fecha);
}

export interface TransicionDelDia {
  /** Instante (ms) del primer momento tras el cambio de hora. */
  instante: number;
  /** Minuto de pared justo antes del cambio (p. ej. 120 = 02:00). */
  minutoAntes: number;
  /** Minuto de pared del primer instante tras el cambio (p. ej. 180 = 03:00). */
  minutoDespues: number;
}

/**
 * Cambio de hora de un día local, o `null` si no lo hay. Solo se usa `Intl` en los dos
 * extremos del día y, si difieren, en una búsqueda binaria sobre la rejilla de 10 minutos.
 */
export function transicionDelDia(fecha: string): TransicionDelDia | null {
  const inicio = inicioDelDia(fecha);
  const fin = inicioDelDia(sumarDias(fecha, 1));
  const paso = 10 * MS_MINUTO;
  const desfaseInicio = desfase(inicio);
  if (desfase(fin - paso) === desfaseInicio) return null;

  let bajo = 0;
  let alto = Math.round((fin - inicio) / paso) - 1;
  while (alto - bajo > 1) {
    const medio = Math.floor((bajo + alto) / 2);
    if (desfase(inicio + medio * paso) === desfaseInicio) bajo = medio;
    else alto = medio;
  }
  const instante = inicio + alto * paso;
  return {
    instante,
    minutoAntes: minutosDelDia(instante - paso) + 10,
    minutoDespues: minutosDelDia(instante),
  };
}

/** Todas las fechas `AAAA-MM-DD` de un mes `AAAA-MM`. */
export function diasDelMes(mes: string): string[] {
  const [anio, m] = mes.split('-').map(Number);
  const total = new Date(Date.UTC(anio, m, 0)).getUTCDate();
  return Array.from({ length: total }, (_, i) => `${mes}-${dosCifras(i + 1)}`);
}

/** Mes `AAAA-MM` en el que está un instante, en `Europe/Madrid`. */
export function mesActual(instante: number): string {
  return fechaLocal(instante).slice(0, 7);
}

/** Mes `AAAA-MM` desplazado `n` meses. */
export function sumarMeses(mes: string, n: number): string {
  const [anio, m] = mes.split('-').map(Number);
  const indice = anio * 12 + (m - 1) + n;
  return `${Math.floor(indice / 12)}-${dosCifras((indice % 12) + 1)}`;
}
