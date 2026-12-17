import {
  DiaDisponibilidad,
  DisponibilidadMes,
  EstadoDisponibilidad,
} from '../disponibilidad.model';

/** Estado ficticio y determinista según el día del mes: cada patrón se repite en todos los meses. */
function estadoDeMuestra(dia: number): EstadoDisponibilidad {
  if (dia % 7 === 0) {
    return 'ocupado';
  }
  if (dia % 3 === 0) {
    return 'parcial';
  }
  return 'disponible';
}

/** Datos de prueba para `npm start`: no consultan ninguna API y no representan actuaciones reales. */
export function generarDisponibilidadMock(mes: string): DisponibilidadMes {
  const [anio, numeroMes] = mes.split('-').map(Number);
  const totalDias = new Date(anio, numeroMes, 0).getDate();
  const dias: DiaDisponibilidad[] = Array.from({ length: totalDias }, (_, i) => ({
    fecha: `${mes}-${String(i + 1).padStart(2, '0')}`,
    estado: estadoDeMuestra(i + 1),
  }));
  return { mes, dias };
}
