import { FormControl } from '@angular/forms';
import { ServicioId } from '@core/config/servicios.config';

export type TipoEventoId = ServicioId | 'otros';

/** Motivo por el que el cliente consulta por WhatsApp en lugar de elegir una hora disponible. */
export type ConsultaExcepcional = 'sin-horas' | 'sin-comprobar' | 'mas-24h';

export interface OpcionContacto<T extends string> {
  readonly id: T;
  readonly clave: string;
}

export interface SolicitudContacto {
  readonly nombre: string;
  readonly tipoEvento: TipoEventoId;
  /** Formato `AAAA-MM-DD`. */
  readonly fecha: string;
  readonly localidad: string;
  /** Formato `HH:mm`; vacío solo en una consulta excepcional. */
  readonly hora: string;
  /** Duración en minutos; `0` si no se ha podido indicar. */
  readonly duracionMin: number;
  readonly observaciones: string;
  readonly consulta: ConsultaExcepcional | null;
}

export type CampoContacto = keyof SolicitudContacto;

export interface FormularioContacto {
  nombre: FormControl<string>;
  tipoEvento: FormControl<TipoEventoId | ''>;
  fecha: FormControl<string>;
  /** Horas de la duración (0–24); `null` si el campo está vacío. */
  duracionHoras: FormControl<number | null>;
  /** Minutos de la duración, de `pasoMin` en `pasoMin` (0, 10, … 50). */
  duracionMinutos: FormControl<number>;
  hora: FormControl<string>;
  localidad: FormControl<string>;
  observaciones: FormControl<string>;
}

export type CampoFormulario = keyof FormularioContacto;

/** Franjas del desplegable de horas. */
export type FranjaId = 'madrugada' | 'manana' | 'tarde' | 'noche';

export interface GrupoHoras {
  readonly franja: FranjaId;
  readonly horas: readonly string[];
}
