import { mesDeFecha, sumarMeses } from '../servicios/disponibilidad';

/** Semanas que siempre se pintan, para que la altura del calendario no cambie de un mes a otro. */
export const SEMANAS_VISIBLES = 6;
export const DIAS_SEMANA = 7;

/** Primer y último mes que se pueden mostrar, `AAAA-MM`. */
export interface LimitesMeses {
  readonly desde: string;
  readonly hasta: string;
}

const dosCifras = (n: number): string => String(n).padStart(2, '0');

function partes(fecha: string): { anio: number; mes: number; dia: number } {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return { anio, mes, dia };
}

function formatear(fecha: Date): string {
  return `${fecha.getFullYear()}-${dosCifras(fecha.getMonth() + 1)}-${dosCifras(fecha.getDate())}`;
}

/** Número de días de un mes `AAAA-MM`, con febrero bisiesto incluido. */
export function diasEnMes(mes: string): number {
  const { anio, mes: numero } = partes(`${mes}-01`);
  return new Date(anio, numero, 0).getDate();
}

/** Primer día `AAAA-MM-01` de un mes. */
export function primerDia(mes: string): string {
  return `${mes}-01`;
}

/** Último día de un mes. */
export function ultimoDia(mes: string): string {
  return `${mes}-${dosCifras(diasEnMes(mes))}`;
}

/** Fecha desplazada `n` días, sin pasar por UTC. */
export function sumarDias(fecha: string, n: number): string {
  const { anio, mes, dia } = partes(fecha);
  return formatear(new Date(anio, mes - 1, dia + n));
}

/** Posición del día en la semana empezando en lunes: lunes 0 … domingo 6. */
export function diaDeLaSemana(fecha: string): number {
  const { anio, mes, dia } = partes(fecha);
  return (new Date(anio, mes - 1, dia).getDay() + 6) % DIAS_SEMANA;
}

/**
 * Cuadrícula de un mes: 6 semanas de 7 días empezando en lunes. Los huecos antes del día 1 y
 * después del último día son `null`: no se rellenan con días de otros meses.
 */
export function construirCuadricula(mes: string): (string | null)[][] {
  const huecosIniciales = diaDeLaSemana(primerDia(mes));
  const total = diasEnMes(mes);
  const celdas: (string | null)[] = Array.from(
    { length: SEMANAS_VISIBLES * DIAS_SEMANA },
    (_, i) => {
      const dia = i - huecosIniciales + 1;
      return dia >= 1 && dia <= total ? `${mes}-${dosCifras(dia)}` : null;
    },
  );
  return Array.from({ length: SEMANAS_VISIBLES }, (_, semana) =>
    celdas.slice(semana * DIAS_SEMANA, (semana + 1) * DIAS_SEMANA),
  );
}

/** Meses que se pueden mostrar: desde el de `hoy` hasta `mesesFuturos` después. */
export function limitesMeses(hoy: string, mesesFuturos: number): LimitesMeses {
  const desde = mesDeFecha(hoy);
  return { desde, hasta: sumarMeses(desde, mesesFuturos) };
}

export function mesEnLimites(mes: string, limites: LimitesMeses): boolean {
  return mes >= limites.desde && mes <= limites.hasta;
}

export function puedeRetroceder(mes: string, limites: LimitesMeses): boolean {
  return mes > limites.desde;
}

export function puedeAvanzar(mes: string, limites: LimitesMeses): boolean {
  return mes < limites.hasta;
}

/** Mes anterior o siguiente si queda dentro de los límites; si no, el mismo mes. */
export function cambiarMes(mes: string, paso: -1 | 1, limites: LimitesMeses): string {
  const destino = sumarMeses(mes, paso);
  return mesEnLimites(destino, limites) ? destino : mes;
}

/** El mismo día en otro mes; si ese mes es más corto, su último día. */
function mismoDiaEnMes(fecha: string, mes: string): string {
  const { dia } = partes(fecha);
  return `${mes}-${dosCifras(Math.min(dia, diasEnMes(mes)))}`;
}

function acotar(fecha: string, limites: LimitesMeses): string {
  const minimo = primerDia(limites.desde);
  const maximo = ultimoDia(limites.hasta);
  return fecha < minimo ? minimo : fecha > maximo ? maximo : fecha;
}

/**
 * Fecha a la que pasa el foco al pulsar una tecla de navegación, o `null` si la tecla no navega.
 * Flechas: un día o una semana. `Home`/`End`: lunes y domingo de la semana. `PageUp`/`PageDown`:
 * mismo día del mes anterior o siguiente. El resultado nunca sale de los límites.
 */
export function moverFoco(fecha: string, tecla: string, limites: LimitesMeses): string | null {
  const posicion = diaDeLaSemana(fecha);
  let destino: string;
  switch (tecla) {
    case 'ArrowLeft':
      destino = sumarDias(fecha, -1);
      break;
    case 'ArrowRight':
      destino = sumarDias(fecha, 1);
      break;
    case 'ArrowUp':
      destino = sumarDias(fecha, -DIAS_SEMANA);
      break;
    case 'ArrowDown':
      destino = sumarDias(fecha, DIAS_SEMANA);
      break;
    case 'Home':
      destino = sumarDias(fecha, -posicion);
      break;
    case 'End':
      destino = sumarDias(fecha, DIAS_SEMANA - 1 - posicion);
      break;
    case 'PageUp':
      destino = mismoDiaEnMes(fecha, sumarMeses(mesDeFecha(fecha), -1));
      break;
    case 'PageDown':
      destino = mismoDiaEnMes(fecha, sumarMeses(mesDeFecha(fecha), 1));
      break;
    default:
      return null;
  }
  return acotar(destino, limites);
}

/** `true` si el texto es una fecha `AAAA-MM-DD` que existe. */
export function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }
  const { anio, mes, dia } = partes(fecha);
  const real = new Date(anio, mes - 1, dia);
  return real.getFullYear() === anio && real.getMonth() === mes - 1 && real.getDate() === dia;
}
