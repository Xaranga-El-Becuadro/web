/** Estado de un día según la API de disponibilidad. */
export type EstadoDisponibilidad = 'disponible' | 'parcial' | 'ocupado';

/** Estado que pinta el calendario: añade lo que la API no sabe (`desconocido`) o no necesita (`pasado`). */
export type EstadoDia = EstadoDisponibilidad | 'desconocido' | 'pasado';

export interface DiaDisponibilidad {
  /** `AAAA-MM-DD`. */
  readonly fecha: string;
  readonly estado: EstadoDisponibilidad;
}

/** Respuesta de `GET /disponibilidad?mes=AAAA-MM`. */
export interface DisponibilidadMes {
  /** `AAAA-MM`. */
  readonly mes: string;
  readonly dias: readonly DiaDisponibilidad[];
}

/** Situación de un mes en el servicio: pedido, fallido o cargado con el estado de cada fecha. */
export type EstadoMes =
  | { readonly tipo: 'cargando' }
  | { readonly tipo: 'error' }
  | { readonly tipo: 'listo'; readonly dias: ReadonlyMap<string, EstadoDisponibilidad> };

export interface ModuloMock {
  generarDisponibilidadMock(mes: string): DisponibilidadMes;
}

/** Carga bajo demanda los datos de prueba. */
export type CargadorMock = () => Promise<ModuloMock>;

/** Respuesta de `GET /horarios?fecha=AAAA-MM-DD&duracion=N`. */
export interface RespuestaHorarios {
  /** `AAAA-MM-DD`. */
  readonly fecha: string;
  /** Minutos. */
  readonly duracion: number;
  /** Horas de inicio `HH:mm`, únicas y ordenadas. */
  readonly horariosDisponibles: readonly string[];
}

export interface ModuloMockHorarios {
  generarHorariosMock(fecha: string, duracionMin: number, ahora?: Date): RespuestaHorarios;
}

/** Carga bajo demanda los datos de prueba de las horas. */
export type CargadorMockHorarios = () => Promise<ModuloMockHorarios>;

export interface ConfigDisponibilidad {
  /** URL del endpoint mensual; `null` hace que el servicio use datos de prueba. */
  readonly url: string | null;
  /** URL del endpoint de horas; `null` hace que el servicio use datos de prueba. */
  readonly urlHorarios: string | null;
  /** Meses por delante del actual que se pueden consultar. */
  readonly mesesFuturos: number;
}
