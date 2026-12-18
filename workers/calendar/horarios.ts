import { MS_ANTELACION, MS_DURACION_MINIMA, MS_PASO, MS_SEPARACION, REGLAS } from './reglas.ts';
import {
  inicioDelDia,
  MS_MINUTO,
  sumarDias,
  transicionDelDia,
  type TransicionDelDia,
} from './zona-horaria.ts';

export type EstadoDisponibilidad = 'disponible' | 'parcial' | 'ocupado';

export interface Bloque {
  /** Instante de inicio en ms (inclusivo). */
  inicio: number;
  /** Instante de fin en ms (exclusivo). */
  fin: number;
}

export interface Candidato {
  /** Instante real del inicio, en ms. */
  instante: number;
  /** Hora de pared `HH:mm` en `Europe/Madrid`. */
  etiqueta: string;
}

const PASOS_POR_DIA = (24 * 60) / REGLAS.pasoMin;

function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

function etiquetaDeMinutos(minutos: number): string {
  return `${dosCifras(Math.floor(minutos / 60))}:${dosCifras(minutos % 60)}`;
}

const ETIQUETAS: string[] = Array.from({ length: PASOS_POR_DIA }, (_, i) =>
  etiquetaDeMinutos(i * REGLAS.pasoMin),
);

/**
 * Horas de inicio de una fecha: una cada `pasoMin` en tiempo real desde las 00:00 locales.
 * La etiqueta se deduce por desplazamiento, sin `Intl` por candidato. En el cambio de marzo no
 * hay candidatos inexistentes y en el de octubre cada etiqueta sale una vez (la de verano).
 */
export function candidatosDelDia(fecha: string): Candidato[] {
  const inicio = inicioDelDia(fecha);
  const transicion: TransicionDelDia | null = transicionDelDia(fecha);
  const candidatos: Candidato[] = [];

  if (!transicion) {
    for (let i = 0; i < PASOS_POR_DIA; i++) {
      candidatos.push({ instante: inicio + i * MS_PASO, etiqueta: ETIQUETAS[i] });
    }
    return candidatos;
  }

  const fin = inicioDelDia(sumarDias(fecha, 1));
  for (let instante = inicio; instante < fin; instante += MS_PASO) {
    let minutos: number;
    if (instante < transicion.instante) {
      minutos = (instante - inicio) / MS_MINUTO;
    } else {
      minutos = transicion.minutoDespues + (instante - transicion.instante) / MS_MINUTO;
      // Segunda repetición de la hora en octubre: solo se ofrece la primera.
      if (minutos < transicion.minutoAntes) continue;
    }
    candidatos.push({ instante, etiqueta: ETIQUETAS[minutos / REGLAS.pasoMin] });
  }
  return candidatos;
}

/**
 * Amplía cada bloque `[inicio, fin)` con la separación por lado, los ordena y funde los que se
 * solapan o se tocan. El margen se aplica aquí y no se vuelve a aplicar al comparar.
 */
export function ampliarYFundir(bloques: Bloque[]): Bloque[] {
  const ampliados = bloques
    .filter(({ inicio, fin }) => inicio < fin)
    .map(({ inicio, fin }): Bloque => ({
      inicio: inicio - MS_SEPARACION,
      fin: fin + MS_SEPARACION,
    }))
    .sort((a, b) => a.inicio - b.inicio);

  const fundidos: Bloque[] = [];
  for (const bloque of ampliados) {
    const ultimo = fundidos[fundidos.length - 1];
    if (ultimo && bloque.inicio < ultimo.fin) {
      if (bloque.fin > ultimo.fin) ultimo.fin = bloque.fin;
    } else {
      fundidos.push({ ...bloque });
    }
  }
  return fundidos;
}

/** Primer bloque fundido cuyo fin es posterior a `instante`. */
function primerBloque(fundidos: Bloque[], instante: number): number {
  let bajo = 0;
  let alto = fundidos.length;
  while (bajo < alto) {
    const medio = (bajo + alto) >>> 1;
    if (fundidos[medio].fin <= instante) bajo = medio + 1;
    else alto = medio;
  }
  return bajo;
}

/** Candidatos de `candidatos` cuyo `[s, s + duración)` no toca ningún bloque fundido. */
function validos(
  candidatos: Candidato[],
  duracionMs: number,
  fundidos: Bloque[],
  minimo: number,
): Candidato[] {
  const resultado: Candidato[] = [];
  if (candidatos.length === 0) return resultado;
  let j = primerBloque(fundidos, candidatos[0].instante);
  for (const candidato of candidatos) {
    if (candidato.instante < minimo) continue;
    while (j < fundidos.length && fundidos[j].fin <= candidato.instante) j++;
    // Tocar el límite exacto es válido.
    if (j === fundidos.length || fundidos[j].inicio >= candidato.instante + duracionMs) {
      resultado.push(candidato);
    }
  }
  return resultado;
}

function estadoConFundidos(fecha: string, fundidos: Bloque[]): EstadoDisponibilidad {
  const candidatos = candidatosDelDia(fecha);
  const total = validos(candidatos, MS_DURACION_MINIMA, fundidos, -Infinity).length;
  if (total === candidatos.length) return 'disponible';
  return total > 0 ? 'parcial' : 'ocupado';
}

/**
 * Etiquetas `HH:mm` de las horas de inicio válidas de `fecha` para `duracionMin`. Con `ahora`
 * se descartan los inicios anteriores a `ahora + antelación`.
 */
export function horasValidas(
  fecha: string,
  duracionMin: number,
  bloques: Bloque[],
  ahora?: number,
): string[] {
  const minimo = ahora === undefined ? -Infinity : ahora + MS_ANTELACION;
  return validos(
    candidatosDelDia(fecha),
    duracionMin * MS_MINUTO,
    ampliarYFundir(bloques),
    minimo,
  ).map(({ etiqueta }) => etiqueta);
}

/** `disponible` si valen todas las horas para 30 min, `parcial` si vale alguna y `ocupado` si ninguna. */
export function estadoDelDia(fecha: string, bloques: Bloque[]): EstadoDisponibilidad {
  return estadoConFundidos(fecha, ampliarYFundir(bloques));
}

/** Igual que `estadoDelDia` con los bloques ya ampliados y fundidos (varios días seguidos). */
export function estadoDelDiaFundido(fecha: string, fundidos: Bloque[]): EstadoDisponibilidad {
  return estadoConFundidos(fecha, fundidos);
}
