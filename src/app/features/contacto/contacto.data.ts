import { REGLAS_CLIENTE } from '@core/config/disponibilidad.reglas';
import { SERVICIOS } from '@core/config/servicios.config';
import { CampoFormulario, FranjaId, OpcionContacto, TipoEventoId } from './contacto.model';

export const TIPO_EVENTO_OTROS = {
  id: 'otros',
  clave: 'contacto.tiposEvento.otros',
} as const satisfies OpcionContacto<TipoEventoId>;

/** Los servicios del catálogo más «Otros», sin duplicar su definición. */
export const TIPOS_EVENTO: readonly OpcionContacto<TipoEventoId>[] = [
  ...SERVICIOS.map((servicio) => ({ id: servicio.id, clave: servicio.claveNombre })),
  TIPO_EVENTO_OTROS,
];

export const LIMITES = {
  nombre: { min: 2, max: 80 },
  localidad: { min: 2, max: 100 },
  observaciones: { max: 500 },
  duracionHoras: { min: 0, max: REGLAS_CLIENTE.duracionMaximaMin / 60 },
} as const;

/** Minutos que ofrece el selector de la duración: 0, 10, … 50. */
export const OPCIONES_MINUTOS: readonly number[] = Array.from(
  { length: 60 / REGLAS_CLIENTE.pasoMin },
  (_, i) => i * REGLAS_CLIENTE.pasoMin,
);

/** Franjas del desplegable con su primera hora (`HH:mm`), en orden. La última llega a las 23:50. */
export const FRANJAS = [
  { id: 'madrugada', desde: '00:00' },
  { id: 'manana', desde: '06:00' },
  { id: 'tarde', desde: '12:00' },
  { id: 'noche', desde: '20:00' },
] as const satisfies readonly { id: FranjaId; desde: string }[];

/** Orden de los campos en el formulario, para llevar el foco al primer inválido. */
export const ORDEN_CAMPOS = [
  'nombre',
  'tipoEvento',
  'fecha',
  'duracionHoras',
  'duracionMinutos',
  'hora',
  'localidad',
  'observaciones',
] as const satisfies readonly CampoFormulario[];
