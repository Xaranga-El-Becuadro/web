import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { TELEFONO_WHATSAPP } from '@core/config/contacto.config';
import { DURACIONES, LIMITES, ORDEN_CAMPOS, TIPOS_EVENTO } from './contacto.data';
import { CampoContacto, FormularioContacto, SolicitudContacto } from './contacto.model';
import { fechaDesdeHoy, hoyLocal, opcionDe, textoRequerido } from './contacto.validadores';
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
  'opcionInvalida',
  'longitudMinima',
  'longitudMaxima',
] as const;

@Component({
  selector: 'app-contacto',
  imports: [ReactiveFormsModule, TranslatePipe, NgTemplateOutlet],
  templateUrl: './contacto.html',
  styleUrl: './contacto.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contacto {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly whatsapp = inject(Whatsapp);
  private readonly documento = inject(DOCUMENT);
  private readonly telefono = inject(TELEFONO_WHATSAPP);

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
    fecha: this.fb.control('', [Validators.required, fechaDesdeHoy()]),
    localidad: this.fb.control('', textoRequerido(LIMITES.localidad.min, LIMITES.localidad.max)),
    hora: this.fb.control(''),
    duracion: this.fb.control<FormularioContacto['duracion']['value']>('por-determinar', [
      opcionDe(DURACIONES.map((duracion) => duracion.id)),
    ]),
    observaciones: this.fb.control('', Validators.maxLength(LIMITES.observaciones.max)),
  });

  /** Cualquier cambio del formulario (valor, estado, tocado) vuelve a evaluar la plantilla. */
  private readonly eventos = toSignal(this.formulario.events, { initialValue: null });

  protected readonly sinWhatsapp = signal(false);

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
