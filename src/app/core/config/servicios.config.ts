export interface Servicio {
  readonly id: string;
  readonly claveNombre: string;
  readonly claveDescripcion: string;
  readonly claveAlt: string;
  readonly imagen?: string;
}

// Contenido pendiente de validar: textos de Semana Santa y alt.
// Las fotos definitivas (.webp) se cambian en `imagen`.
export const SERVICIOS = [
  {
    id: 'fallas',
    claveNombre: 'servicios.items.fallas.nombre',
    claveDescripcion: 'servicios.items.fallas.descripcion',
    claveAlt: 'servicios.items.fallas.alt',
    imagen: '/images/servicios/fallas.jpg',
  },
  {
    id: 'fiestas-patronales',
    claveNombre: 'servicios.items.fiestasPatronales.nombre',
    claveDescripcion: 'servicios.items.fiestasPatronales.descripcion',
    claveAlt: 'servicios.items.fiestasPatronales.alt',
    imagen: '/images/servicios/fiestas-patronales.jpg',
  },
  {
    id: 'moros-cristianos',
    claveNombre: 'servicios.items.morosCristianos.nombre',
    claveDescripcion: 'servicios.items.morosCristianos.descripcion',
    claveAlt: 'servicios.items.morosCristianos.alt',
    imagen: '/images/servicios/moros-cristianos.jpg',
  },
  {
    id: 'semana-santa',
    claveNombre: 'servicios.items.semanaSanta.nombre',
    claveDescripcion: 'servicios.items.semanaSanta.descripcion',
    claveAlt: 'servicios.items.semanaSanta.alt',
    imagen: '/images/servicios/semana-santa.jpg',
  },
  {
    id: 'despedidas',
    claveNombre: 'servicios.items.despedidas.nombre',
    claveDescripcion: 'servicios.items.despedidas.descripcion',
    claveAlt: 'servicios.items.despedidas.alt',
    imagen: '/images/servicios/despedidas.jpg',
  },
  {
    id: 'eventos-privados',
    claveNombre: 'servicios.items.eventosPrivados.nombre',
    claveDescripcion: 'servicios.items.eventosPrivados.descripcion',
    claveAlt: 'servicios.items.eventosPrivados.alt',
    imagen: '/images/servicios/eventos-privados.jpg',
  },
] as const satisfies readonly Servicio[];

export type ServicioId = (typeof SERVICIOS)[number]['id'];
