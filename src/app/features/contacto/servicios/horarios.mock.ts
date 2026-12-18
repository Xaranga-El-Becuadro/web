import { REGLAS_CLIENTE } from '@core/config/disponibilidad.reglas';
import { RespuestaHorarios } from '../disponibilidad.model';

const MINUTOS_DIA = 24 * 60;
/** Los días parciales de prueba no tienen horas para duraciones mayores que esta (min). */
const DURACION_SIN_HORAS_MIN = 20 * 60;

function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

function etiqueta(minutos: number): string {
  return `${dosCifras(Math.floor(minutos / 60))}:${dosCifras(minutos % 60)}`;
}

/**
 * Datos de prueba para `npm start`: no consultan ninguna API y no representan actuaciones reales.
 * Los días múltiplos de 3 (parciales en el calendario de prueba) tienen una actuación de 12:00 a
 * 15:00 con la separación de 90 min por lado y no admiten duraciones de más de 20 h (sin horas);
 * el resto está libre. Hoy aplica la antelación.
 */
export function generarHorariosMock(
  fecha: string,
  duracionMin: number,
  ahora: Date = new Date(),
): RespuestaHorarios {
  const dia = Number(fecha.slice(8, 10));
  const hoy = `${ahora.getFullYear()}-${dosCifras(ahora.getMonth() + 1)}-${dosCifras(ahora.getDate())}`;
  const primeraHoy =
    fecha === hoy ? ahora.getHours() * 60 + ahora.getMinutes() + REGLAS_CLIENTE.antelacionMin : 0;
  const separacion = 90;
  const bloqueoDesde = 12 * 60 - separacion;
  const bloqueoHasta = 15 * 60 + separacion;
  const conActuacion = dia % 3 === 0;
  if (conActuacion && duracionMin > DURACION_SIN_HORAS_MIN) {
    return { fecha, duracion: duracionMin, horariosDisponibles: [] };
  }

  const horas: string[] = [];
  for (let inicio = 0; inicio < MINUTOS_DIA; inicio += REGLAS_CLIENTE.pasoMin) {
    if (inicio < primeraHoy) continue;
    const fin = inicio + duracionMin;
    if (conActuacion && inicio < bloqueoHasta && fin > bloqueoDesde) continue;
    horas.push(etiqueta(inicio));
  }
  return { fecha, duracion: duracionMin, horariosDisponibles: horas };
}
