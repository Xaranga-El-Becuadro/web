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
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, EMPTY, map, switchMap, tap } from 'rxjs';
import { TELEFONO_WHATSAPP } from '@core/config/contacto.config';
import { Calendario } from './calendario/calendario';
import { LIMITES, OPCIONES_MINUTOS, ORDEN_CAMPOS, TIPOS_EVENTO } from './contacto.data';
import {
  CampoFormulario,
  ConsultaExcepcional,
  FormularioContacto,
  SolicitudContacto,
} from './contacto.model';
import { agruparHoras, finDeActuacion, formatearDuracion } from './contacto.utilidades';
import {
  ContextoHora,
  duracionValida,
  fechaDesdeHoy,
  fechaDisponible,
  horaDisponible,
  hoyLocal,
  minutosDeDuracion,
  opcionDe,
  textoRequerido,
} from './contacto.validadores';
import { Disponibilidad, mesDeFecha } from './servicios/disponibilidad';
import { Horarios } from './servicios/horarios';
import { Whatsapp } from './servicios/whatsapp';

export interface ErrorCampo {
  readonly clave: string;
  readonly params: Record<string, number>;
}

/** Qué se le ofrece al visitante en el campo de la hora. */
export type EstadoHora =
  /** Falta una fecha o una duración válida: no hay nada que consultar. */
  | { readonly tipo: 'bloqueada' }
  /** Se está esperando o consultando la API. */
  | { readonly tipo: 'cargando' }
  /** La API respondió: solo valen estas horas. */
  | { readonly tipo: 'lista'; readonly horas: readonly string[] }
  /** No se puede comprobar: la hora se escribe a mano. */
  | { readonly tipo: 'manual' };

const BLOQUEADA: EstadoHora = { tipo: 'bloqueada' };
const CARGANDO: EstadoHora = { tipo: 'cargando' };
const MANUAL: EstadoHora = { tipo: 'manual' };

interface Resultado {
  /** `AAAA-MM-DD|minutos` a la que responde. */
  readonly clave: string;
  readonly estado: 'cargando' | 'error' | 'listo';
  readonly horas: readonly string[];
}

/** Espera tras el último cambio de fecha o duración antes de pedir las horas. */
export const ESPERA_HORARIOS_MS = 400;

/** Campos que debe tener bien una consulta excepcional, en el orden en que se enfocan. */
const CAMPOS_CONSULTA = ['nombre', 'tipoEvento', 'fecha', 'localidad'] as const;

/** Orden en que se elige el error que se muestra cuando un campo tiene varios. */
const PRIORIDAD_ERRORES = [
  'requerido',
  'soloEspacios',
  'fechaInvalida',
  'fechaPasada',
  'fechaOcupada',
  'duracionInvalida',
  'duracionExcesiva',
  'horaNoDisponible',
  'horaInvalida',
  'horaPasada',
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
  private readonly horarios = inject(Horarios);

  protected readonly limites = LIMITES;
  protected readonly tiposEvento = TIPOS_EVENTO;
  protected readonly opcionesMinutos = OPCIONES_MINUTOS;
  protected readonly fechaMinima = hoyLocal();

  private readonly duracionMinutos = this.fb.control(0);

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
    duracionHoras: this.fb.control<number | null>(
      null,
      duracionValida(() => this.duracionMinutos.value),
    ),
    duracionMinutos: this.duracionMinutos,
    hora: this.fb.control(
      '',
      horaDisponible(() => this.contextoHora()),
    ),
    localidad: this.fb.control('', textoRequerido(LIMITES.localidad.min, LIMITES.localidad.max)),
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

  /** La hora elegida dejó de estar disponible al cambiar la fecha o la duración y se vació. */
  protected readonly horaDescartada = signal(false);

  /** Última respuesta de la API, con la consulta a la que corresponde. */
  private readonly resultado = signal<Resultado | null>(null);

  /** Minutos de la duración, o `null` si las horas no son un entero. */
  private readonly duracionTotal = computed(() => {
    this.eventos();
    const { duracionHoras, duracionMinutos } = this.formulario.controls;
    return minutosDeDuracion(duracionHoras.value, duracionMinutos.value);
  });

  private readonly fechaValida = computed(() => {
    this.eventos();
    const { fecha } = this.formulario.controls;
    return fecha.value !== '' && fecha.valid;
  });

  private readonly duracionCorrecta = computed(() => {
    this.eventos();
    return this.formulario.controls.duracionHoras.valid && this.duracionTotal() !== null;
  });

  /** Qué se sabe de la fecha elegida: sin datos del mes, esperándolos o con su estado. */
  private readonly situacionFecha = computed<'pendiente' | 'sin-datos' | 'conocida'>(() => {
    const fecha = this.fechaSeleccionada();
    const mes = this.disponibilidad.meses().get(mesDeFecha(fecha));
    if (!mes) {
      return this.disponibilidad.mesEnVentana(mesDeFecha(fecha)) ? 'pendiente' : 'sin-datos';
    }
    if (mes.tipo === 'cargando') return 'pendiente';
    if (mes.tipo === 'error') return 'sin-datos';
    return mes.dias.has(fecha) ? 'conocida' : 'sin-datos';
  });

  /** `AAAA-MM-DD|minutos` de lo que hay que consultar, o `null` si todavía no se puede. */
  private readonly clave = computed(() => {
    if (!this.fechaValida() || !this.duracionCorrecta() || this.situacionFecha() !== 'conocida') {
      return null;
    }
    return `${this.fechaSeleccionada()}|${this.duracionTotal()}`;
  });

  protected readonly estadoHora = computed<EstadoHora>(
    () => {
      if (!this.fechaValida() || !this.duracionCorrecta()) return BLOQUEADA;
      const situacion = this.situacionFecha();
      if (situacion === 'sin-datos') return MANUAL;
      const clave = this.clave();
      if (situacion === 'pendiente' || clave === null) return CARGANDO;
      const resultado = this.resultado();
      if (resultado?.clave !== clave || resultado.estado === 'cargando') return CARGANDO;
      return resultado.estado === 'error' ? MANUAL : { tipo: 'lista', horas: resultado.horas };
    },
    {
      equal: (a, b) =>
        a.tipo === b.tipo && (a.tipo !== 'lista' || a.horas === (b as typeof a).horas),
    },
  );

  protected readonly horasEnLista = computed(() => {
    const estado = this.estadoHora();
    return estado.tipo === 'lista' ? estado.horas : [];
  });

  protected readonly gruposHoras = computed(() => agruparHoras(this.horasEnLista()));

  /** La API respondió pero no hay ninguna hora para esa fecha y duración. */
  protected readonly sinHoras = computed(() => {
    const estado = this.estadoHora();
    return estado.tipo === 'lista' && estado.horas.length === 0;
  });

  /** Motivo por el que se ofrece consultar por WhatsApp en lugar de elegir una hora. */
  protected readonly consultaPosible = computed<ConsultaExcepcional | null>(() => {
    this.eventos();
    if (this.formulario.controls.duracionHoras.errors?.['duracionExcesiva']) return 'mas-24h';
    return this.sinHoras() ? 'sin-horas' : null;
  });

  /** Resumen de lo elegido, cuando hay fecha, duración y una hora válida. */
  protected readonly resumen = computed(() => {
    this.eventos();
    const { hora } = this.formulario.controls;
    const minutos = this.duracionTotal();
    if (!this.fechaValida() || !this.duracionCorrecta() || minutos === null) return null;
    if (hora.value === '' || hora.invalid) return null;
    const fecha = this.fechaSeleccionada();
    const fin = finDeActuacion(fecha, hora.value, minutos);
    return {
      fecha: this.formatearFecha(fecha),
      hora: hora.value,
      duracion: formatearDuracion(minutos),
      finHora: fin.hora,
      finFecha: fin.fecha === fecha ? null : this.formatearFecha(fin.fecha),
    };
  });

  constructor() {
    // Los minutos cambian el total de la duración, que se valida en el control de las horas.
    this.duracionMinutos.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.formulario.controls.duracionHoras.updateValueAndValidity());

    // Elegir una hora la da por buena: el aviso de hora descartada ya no aplica.
    this.formulario.controls.hora.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((hora) => hora !== '' && this.horaDescartada.set(false));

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

    // Las horas se piden tras una pausa y la petición anterior, si sigue en curso, se cancela.
    toObservable(this.clave)
      .pipe(
        debounceTime(ESPERA_HORARIOS_MS),
        distinctUntilChanged(),
        tap((clave) => clave === null && this.resultado.set(null)),
        switchMap((clave) => {
          if (clave === null) return EMPTY;
          const [fecha, minutos] = clave.split('|');
          return this.horarios
            .consultar(fecha, Number(minutos))
            .pipe(map((respuesta): Resultado => ({ clave, ...respuesta })));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((resultado) => this.resultado.set(resultado));

    // Al cambiar lo que se puede elegir, la hora se vuelve a comprobar: con la lista, se conserva
    // solo si sigue en ella; si no, se vacía y se avisa.
    effect(() => {
      const estado = this.estadoHora();
      untracked(() => {
        const { hora } = this.formulario.controls;
        if (estado.tipo !== 'lista') {
          this.horaDescartada.set(false);
        } else if (hora.value !== '' && !estado.horas.includes(hora.value)) {
          hora.setValue('');
          this.horaDescartada.set(true);
        }
        hora.updateValueAndValidity();
      });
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
      this.enfocarPrimerInvalido(ORDEN_CAMPOS);
      return;
    }
    const consulta = this.estadoHora().tipo === 'manual' ? 'sin-comprobar' : null;
    this.abrirWhatsapp(this.solicitud(consulta));
  }

  /**
   * Consulta por WhatsApp cuando no hay horas o la duración pasa de 24 h. Solo exige datos de
   * contacto válidos: la duración y la hora no se pueden dar por buenas.
   */
  protected consultar(): void {
    const consulta = this.consultaPosible();
    if (consulta === null) return;
    this.sinWhatsapp.set(false);
    const { controls } = this.formulario;
    for (const campo of CAMPOS_CONSULTA) controls[campo].markAsTouched();
    if (CAMPOS_CONSULTA.some((campo) => controls[campo].invalid)) {
      this.enfocarPrimerInvalido(CAMPOS_CONSULTA);
      return;
    }
    this.abrirWhatsapp({ ...this.solicitud(consulta), hora: '' });
  }

  /** Vacía el formulario y quita errores y avisos. */
  protected cancelar(): void {
    this.sinWhatsapp.set(false);
    this.formulario.reset();
  }

  /** Error visible del campo, o `null` si es válido o aún no se ha tocado. */
  protected error(campo: CampoFormulario): ErrorCampo | null {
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

  /** `AAAA-MM-DD` → `DD/MM/AAAA`. */
  protected formatearFecha(fecha: string): string {
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  /** Qué comprobar de la hora ahora mismo; sin formulario aún (al crear los controles), nada. */
  private contextoHora(): ContextoHora {
    if (!this.formulario) return { modo: 'pendiente' };
    const estado = this.estadoHora();
    if (estado.tipo === 'lista') return { modo: 'lista', horas: estado.horas };
    if (estado.tipo === 'manual') {
      return { modo: 'manual', hoy: this.fechaSeleccionada() === hoyLocal(), ahora: new Date() };
    }
    return { modo: 'pendiente' };
  }

  private solicitud(consulta: ConsultaExcepcional | null): SolicitudContacto {
    const valor = this.formulario.getRawValue();
    return {
      nombre: valor.nombre,
      tipoEvento: valor.tipoEvento as SolicitudContacto['tipoEvento'],
      fecha: valor.fecha,
      localidad: valor.localidad,
      hora: valor.hora,
      duracionMin: minutosDeDuracion(valor.duracionHoras, valor.duracionMinutos) ?? 0,
      observaciones: valor.observaciones,
      consulta,
    };
  }

  private abrirWhatsapp(solicitud: SolicitudContacto): void {
    const mensaje = this.whatsapp.construirMensaje(this.whatsapp.normalizar(solicitud));
    const enlace = this.whatsapp.construirEnlace(this.telefono, mensaje);
    if (enlace === null) {
      this.sinWhatsapp.set(true);
      return;
    }
    this.whatsapp.abrir(enlace);
    this.formulario.reset();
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

  private enfocarPrimerInvalido(orden: readonly CampoFormulario[]): void {
    const campo = orden.find((nombre) => this.formulario.controls[nombre].invalid);
    this.documento.getElementById(`contacto-${campo}`)?.focus();
  }
}
