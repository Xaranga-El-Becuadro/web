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
    imagen: '/images/servicios/fallas.webp',
  },
  {
    id: 'fiestas-patronales',
    claveNombre: 'servicios.items.fiestasPatronales.nombre',
    claveDescripcion: 'servicios.items.fiestasPatronales.descripcion',
    claveAlt: 'servicios.items.fiestasPatronales.alt',
    imagen: '/images/servicios/fiestas-patronales.webp',
  },
  {
    id: 'bodas',
    claveNombre: 'servicios.items.bodas.nombre',
    claveDescripcion: 'servicios.items.bodas.descripcion',
    claveAlt: 'servicios.items.bodas.alt',
    imagen: '/images/servicios/bodas.webp',
  },
  {
    id: 'semana-santa',
    claveNombre: 'servicios.items.semanaSanta.nombre',
    claveDescripcion: 'servicios.items.semanaSanta.descripcion',
    claveAlt: 'servicios.items.semanaSanta.alt',
    imagen: '/images/servicios/semana-santa.webp',
  },
  {
    id: 'despedidas',
    claveNombre: 'servicios.items.despedidas.nombre',
    claveDescripcion: 'servicios.items.despedidas.descripcion',
    claveAlt: 'servicios.items.despedidas.alt',
    imagen: '/images/servicios/despedidas.webp',
  },
] as const satisfies readonly Servicio[];

export type ServicioId = (typeof SERVICIOS)[number]['id'];
