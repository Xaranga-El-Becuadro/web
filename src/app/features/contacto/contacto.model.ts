import { FormControl } from '@angular/forms';
import { ServicioId } from '@core/config/servicios.config';

export type TipoEventoId = ServicioId | 'otros';

export type DuracionId = 'por-determinar' | '1h' | '1h30' | '2h' | '2h30' | '3h' | '4h' | 'mas-4h';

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
  /** Formato `HH:mm` o vacío si no se indica. */
  readonly hora: string;
  readonly duracion: DuracionId;
  readonly observaciones: string;
}

export type CampoContacto = keyof SolicitudContacto;

export interface FormularioContacto {
  nombre: FormControl<string>;
  tipoEvento: FormControl<TipoEventoId | ''>;
  fecha: FormControl<string>;
  localidad: FormControl<string>;
  hora: FormControl<string>;
  duracion: FormControl<DuracionId>;
  observaciones: FormControl<string>;
}
