import { EstiloMusical } from './servicio.model';

// Contenido pendiente de validar: estilos musicales.
export const ESTILOS_MUSICALES = [
  { id: 'pop', clave: 'servicios.estilos.items.pop' },
  { id: 'rock', clave: 'servicios.estilos.items.rock' },
  { id: 'reggaeton', clave: 'servicios.estilos.items.reggaeton' },
  { id: 'pasodobles', clave: 'servicios.estilos.items.pasodobles' },
  { id: 'tradicional', clave: 'servicios.estilos.items.tradicional' },
  { id: 'exitos', clave: 'servicios.estilos.items.exitos' },
] as const satisfies readonly EstiloMusical[];
