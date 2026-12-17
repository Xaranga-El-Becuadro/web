import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { TELEFONO_WHATSAPP } from '@core/config/contacto.config';
import { Calendario } from './calendario/calendario';
import { DURACIONES, LIMITES, ORDEN_CAMPOS, TIPOS_EVENTO } from './contacto.data';
import { CampoContacto, FormularioContacto, SolicitudContacto } from './contacto.model';
import {
  fechaDesdeHoy,
  fechaDisponible,
  hoyLocal,
  opcionDe,
  textoRequerido,
} from './contacto.validadores';
import { Disponibilidad, mesDeFecha } from './servicios/disponibilidad';
import { Whatsapp } from './servicios/whatsapp';

export interface ErrorCampo {
  readonly clave: string;
  readonly params: Record<string, number>;
}

/** Orden en que se elige el error que se muestra cuando un campo tiene varios. */
const PRIORIDAD_ERRORES = [
  'requerido',
  'soloEspacios',
  'fechaInvalida',
  'fechaPasada',
  'fechaOcupada',
  'opcionInvalida',
  'longitudMinima',
  'longitudMaxima',
] as const;

@Component({
  selector: 'app-contacto',
  imports: [ReactiveFormsModule, TranslatePipe, NgTemplateOutlet, Calendario],
  templateUrl: './contacto.html',
  styleUrl: './contacto.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contacto {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly whatsapp = inject(Whatsapp);
  private readonly documento = inject(DOCUMENT);
  private readonly telefono = inject(TELEFONO_WHATSAPP);
  private readonly disponibilidad = inject(Disponibilidad);

  protected readonly limites = LIMITES;
  protected readonly tiposEvento = TIPOS_EVENTO;
  protected readonly duraciones = DURACIONES;
  protected readonly fechaMinima = hoyLocal();

  protected readonly formulario = this.fb.group<FormularioContacto>({
    nombre: this.fb.control('', textoRequerido(LIMITES.nombre.min, LIMITES.nombre.max)),
    tipoEvento: this.fb.control<FormularioContacto['tipoEvento']['value']>('', [
      Validators.required,
      opcionDe(TIPOS_EVENTO.map((tipo) => tipo.id)),
    ]),
    fecha: this.fb.control('', [
      Validators.required,
      fechaDesdeHoy(),
      fechaDisponible((fecha) => this.disponibilidad.estadoDeFecha(fecha)),
    ]),
    localidad: this.fb.control('', textoRequerido(LIMITES.localidad.min, LIMITES.localidad.max)),
    hora: this.fb.control(''),
    duracion: this.fb.control<FormularioContacto['duracion']['value']>('por-determinar', [
      opcionDe(DURACIONES.map((duracion) => duracion.id)),
    ]),
    observaciones: this.fb.control('', Validators.maxLength(LIMITES.observaciones.max)),
  });

  /** Cualquier cambio del formulario (valor, estado, tocado) vuelve a evaluar la plantilla. */
  private readonly eventos = toSignal(this.formulario.events, { initialValue: null });

  /** Fecha del campo, que el calendario marca como elegida. */
  protected readonly fechaSeleccionada = computed(() => {
    this.eventos();
    return this.formulario.controls.fecha.value;
  });

  protected readonly sinWhatsapp = signal(false);

  constructor() {
    // Al llegar los datos de un mes, la fecha escrita se valida de nuevo contra ellos.
    effect(() => {
      this.disponibilidad.meses();
      untracked(() => this.formulario.controls.fecha.updateValueAndValidity());
    });
    // La fecha del campo pide su mes si aún no está cargado (el servicio ignora lo que no es una fecha válida).
    effect(() => {
      const fecha = this.fechaSeleccionada();
      untracked(() => this.disponibilidad.cargar(mesDeFecha(fecha)));
    });
  }

  /** El visitante elige un día en el calendario: se escribe en el campo como si lo hubiera tecleado. */
  protected elegirFecha(fecha: string): void {
    const control = this.formulario.controls.fecha;
    control.setValue(fecha);
    control.markAsDirty();
    control.markAsTouched();
  }

  protected enviar(): void {
    this.sinWhatsapp.set(false);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.enfocarPrimerInvalido();
      return;
    }
    const mensaje = this.whatsapp.construirMensaje(
      this.whatsapp.normalizar(this.formulario.getRawValue() as SolicitudContacto),
    );
    const enlace = this.whatsapp.construirEnlace(this.telefono, mensaje);
    if (enlace === null) {
      this.sinWhatsapp.set(true);
      return;
    }
    this.whatsapp.abrir(enlace);
    this.formulario.reset();
  }

  /** Vacía el formulario y quita errores y avisos. */
  protected cancelar(): void {
    this.sinWhatsapp.set(false);
    this.formulario.reset();
  }

  /** Error visible del campo, o `null` si es válido o aún no se ha tocado. */
  protected error(campo: CampoContacto): ErrorCampo | null {
    this.eventos();
    const control = this.formulario.controls[campo];
    if (!control.invalid || !control.touched) {
      return null;
    }
    return this.primerError(control.errors);
  }

  protected longitudObservaciones(): number {
    this.eventos();
    return this.formulario.controls.observaciones.value.length;
  }

  private primerError(errores: ValidationErrors | null): ErrorCampo | null {
    if (!errores) {
      return null;
    }
    // Los validadores de Angular publican `required` y `maxlength`: se traducen a los errores propios.
    const propios: ValidationErrors = {
      ...errores,
      ...(errores['required'] ? { requerido: true } : {}),
      ...(errores['maxlength'] ? { longitudMaxima: { max: LIMITES.observaciones.max } } : {}),
    };
    const clave = PRIORIDAD_ERRORES.find((nombre) => nombre in propios);
    if (!clave) {
      return null;
    }
    const detalle: unknown = propios[clave];
    const params =
      typeof detalle === 'object' && detalle !== null ? (detalle as Record<string, number>) : {};
    return { clave: `contacto.errores.${clave}`, params };
  }

  private enfocarPrimerInvalido(): void {
    const campo = ORDEN_CAMPOS.find((nombre) => this.formulario.controls[nombre].invalid);
    this.documento.getElementById(`contacto-${campo}`)?.focus();
  }
}
