import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { EstadoDia } from '../disponibilidad.model';
import { sinInicioHoy } from '../contacto.utilidades';
import { hoyLocal } from '../contacto.validadores';
import { CONFIG_DISPONIBILIDAD, Disponibilidad, mesDeFecha } from '../servicios/disponibilidad';
import {
  cambiarMes,
  construirCuadricula,
  esFechaValida,
  limitesMeses,
  mesEnLimites,
  moverFoco,
  primerDia,
  puedeAvanzar,
  puedeRetroceder,
} from './calendario.utilidades';

/** Claves de traducción de los meses, en orden de enero a diciembre. */
export const CLAVES_MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** Claves de traducción de los días, de lunes a domingo. */
export const CLAVES_DIAS = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
  'domingo',
] as const;

/** Estados que explica la leyenda, en este orden. */
export const ESTADOS_LEYENDA = [
  'disponible',
  'parcial',
  'ocupado',
  'seleccionado',
  'pasado',
  'desconocido',
] as const;

export type EstadoLeyenda = (typeof ESTADOS_LEYENDA)[number];

export interface CeldaDia {
  readonly fecha: string;
  readonly dia: number;
  readonly claveMes: (typeof CLAVES_MESES)[number];
  readonly anio: number;
  readonly estado: EstadoDia;
  readonly esHoy: boolean;
  readonly seleccionada: boolean;
  /** Es la única celda que entra en el orden de tabulación (tabindex itinerante). */
  readonly activa: boolean;
  /** Ocupado y pasado no se pueden elegir, aunque sí enfocar. */
  readonly elegible: boolean;
}

type Anuncio = 'mes' | 'seleccion';

/**
 * Calendario de disponibilidad de solo lectura. Es un componente controlado: no escribe en el
 * formulario, recibe la fecha elegida y emite la que pulsa el visitante.
 */
@Component({
  selector: 'app-calendario',
  imports: [TranslatePipe, NgTemplateOutlet],
  templateUrl: './calendario.html',
  styleUrl: './calendario.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Calendario {
  private readonly servicio = inject(Disponibilidad);
  private readonly config = inject(CONFIG_DISPONIBILIDAD);
  private readonly injector = inject(Injector);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Fecha elegida `AAAA-MM-DD`, o vacía. */
  readonly seleccionada = input('');
  readonly elegida = output<string>();

  protected readonly hoy = hoyLocal();
  /** Hora actual, que se renueva cada minuto: hoy pasa a `pasado` cuando ya no queda ningún inicio. */
  private readonly ahora = signal(new Date());
  protected readonly limites = limitesMeses(this.hoy, this.config.mesesFuturos);
  protected readonly claveDias = CLAVES_DIAS;
  protected readonly leyenda = ESTADOS_LEYENDA;

  private readonly seleccionValida = computed(() => {
    const fecha = this.seleccionada();
    return esFechaValida(fecha) && mesEnLimites(mesDeFecha(fecha), this.limites) ? fecha : '';
  });

  /** Mes visible: vuelve al de la fecha elegida cuando esta cambia desde fuera. */
  protected readonly mes = linkedSignal(() => {
    const fecha = this.seleccionValida();
    return fecha ? mesDeFecha(fecha) : mesDeFecha(this.hoy);
  });

  private readonly activaElegida = linkedSignal<string, string>({
    source: this.seleccionValida,
    computation: (fecha) => fecha,
  });

  private readonly anuncio = linkedSignal<string, Anuncio>({
    source: this.seleccionValida,
    computation: () => 'seleccion',
  });

  protected readonly estadoMes = computed(() => this.servicio.meses().get(this.mes()));
  protected readonly cargando = computed(() => this.estadoMes()?.tipo === 'cargando');
  protected readonly conError = computed(() => this.estadoMes()?.tipo === 'error');

  protected readonly claveMes = computed(() => CLAVES_MESES[Number(this.mes().slice(5, 7)) - 1]);
  protected readonly anio = computed(() => Number(this.mes().slice(0, 4)));
  protected readonly retrocede = computed(() => puedeRetroceder(this.mes(), this.limites));
  protected readonly avanza = computed(() => puedeAvanzar(this.mes(), this.limites));

  /** Fecha enfocable del mes visible: la activa si es de este mes y, si no, una por defecto. */
  private readonly fechaActiva = computed(() => {
    const activa = this.activaElegida();
    const mes = this.mes();
    if (activa && mesDeFecha(activa) === mes) {
      return activa;
    }
    const seleccion = this.seleccionValida();
    if (seleccion && mesDeFecha(seleccion) === mes) {
      return seleccion;
    }
    return mes === mesDeFecha(this.hoy) ? this.hoy : primerDia(mes);
  });

  protected readonly semanas = computed<(CeldaDia | null)[][]>(() => {
    const mes = this.mes();
    const claveMes = this.claveMes();
    const anio = this.anio();
    const activa = this.fechaActiva();
    const seleccion = this.seleccionValida();
    return construirCuadricula(mes).map((semana) =>
      semana.map((fecha) => {
        if (fecha === null) {
          return null;
        }
        const estado = this.estadoDe(fecha);
        return {
          fecha,
          dia: Number(fecha.slice(8, 10)),
          claveMes,
          anio,
          estado,
          esHoy: fecha === this.hoy,
          seleccionada: fecha === seleccion,
          activa: fecha === activa,
          elegible: estado !== 'ocupado' && estado !== 'pasado',
        };
      }),
    );
  });

  /** Estado que explica la línea `aria-live` bajo la cuadrícula, si no hay carga ni error. */
  protected readonly resumen = computed(() => {
    const tipo = this.anuncio();
    if (tipo === 'mes') {
      return { tipo, mes: `contacto.calendario.meses.${this.claveMes()}`, anio: this.anio() };
    }
    const fecha = this.seleccionValida();
    if (!fecha) {
      return null;
    }
    return {
      tipo,
      estado: this.estadoDe(fecha),
      dia: Number(fecha.slice(8, 10)),
      claveMes: CLAVES_MESES[Number(fecha.slice(5, 7)) - 1],
      anio: Number(fecha.slice(0, 4)),
    };
  });

  constructor() {
    const reloj = setInterval(() => this.ahora.set(new Date()), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(reloj));
    effect(() => {
      const mes = this.mes();
      untracked(() => this.servicio.cargar(mes));
    });
  }

  protected cambiar(paso: -1 | 1): void {
    const destino = cambiarMes(this.mes(), paso, this.limites);
    if (destino === this.mes()) {
      return;
    }
    this.mes.set(destino);
    this.activaElegida.set('');
    this.anuncio.set('mes');
  }

  protected reintentar(): void {
    this.servicio.cargar(this.mes());
  }

  protected elegir(celda: CeldaDia): void {
    this.activaElegida.set(celda.fecha);
    if (!celda.elegible) {
      return;
    }
    this.anuncio.set('seleccion');
    this.elegida.emit(celda.fecha);
  }

  protected teclear(evento: KeyboardEvent, celda: CeldaDia): void {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) {
      return;
    }
    const destino = moverFoco(celda.fecha, evento.key, this.limites);
    if (destino === null) {
      return;
    }
    evento.preventDefault();
    if (destino === celda.fecha) {
      return;
    }
    const mesDestino = mesDeFecha(destino);
    if (mesDestino !== this.mes()) {
      this.mes.set(mesDestino);
      this.anuncio.set('mes');
    }
    this.activaElegida.set(destino);
    afterNextRender(() => this.enfocar(destino), { injector: this.injector });
  }

  /**
   * Mismo método para pasado y futuro: lo que no se carga o falla es `desconocido`, nunca
   * disponible. Hoy es `pasado` cuando ya no queda ningún inicio por la antelación mínima.
   */
  private estadoDe(fecha: string): EstadoDia {
    if (fecha < this.hoy || (fecha === this.hoy && sinInicioHoy(this.ahora()))) {
      return 'pasado';
    }
    return this.servicio.estadoDeFecha(fecha);
  }

  private enfocar(fecha: string): void {
    this.anfitrion.nativeElement.querySelector<HTMLElement>(`[data-fecha="${fecha}"]`)?.focus();
  }
}
