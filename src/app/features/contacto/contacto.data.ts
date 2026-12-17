import { SERVICIOS } from '@core/config/servicios.config';
import { CampoContacto, DuracionId, OpcionContacto, TipoEventoId } from './contacto.model';

export const DURACIONES = [
  { id: 'por-determinar', clave: 'contacto.duraciones.por-determinar' },
  { id: '1h', clave: 'contacto.duraciones.1h' },
  { id: '1h30', clave: 'contacto.duraciones.1h30' },
  { id: '2h', clave: 'contacto.duraciones.2h' },
  { id: '2h30', clave: 'contacto.duraciones.2h30' },
  { id: '3h', clave: 'contacto.duraciones.3h' },
  { id: '4h', clave: 'contacto.duraciones.4h' },
  { id: 'mas-4h', clave: 'contacto.duraciones.mas-4h' },
] as const satisfies readonly OpcionContacto<DuracionId>[];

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
} as const;

/** Orden de los campos en el formulario, para llevar el foco al primer inválido. */
export const ORDEN_CAMPOS = [
  'nombre',
  'tipoEvento',
  'fecha',
  'localidad',
  'hora',
  'duracion',
  'observaciones',
] as const satisfies readonly CampoContacto[];
