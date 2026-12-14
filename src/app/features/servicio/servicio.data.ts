import { Servicio } from './servicio.model';

// Contenido provisional: los tipos de evento y estilos definitivos están pendientes de definir.
export const SERVICIOS = [
  {
    id: 'servicio-1',
    claveTitulo: 'servicios.items.servicio1.titulo',
    claveDescripcion: 'servicios.items.servicio1.descripcion',
  },
  {
    id: 'servicio-2',
    claveTitulo: 'servicios.items.servicio2.titulo',
    claveDescripcion: 'servicios.items.servicio2.descripcion',
  },
  {
    id: 'servicio-3',
    claveTitulo: 'servicios.items.servicio3.titulo',
    claveDescripcion: 'servicios.items.servicio3.descripcion',
  },
] as const satisfies readonly Servicio[];
