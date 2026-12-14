import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { SelectorIdioma } from '../selector-idioma/selector-idioma';

export interface EnlaceNavegacion {
  readonly ancla: string;
  readonly clave: string;
}

export const ENLACES_NAVEGACION: readonly EnlaceNavegacion[] = [
  { ancla: 'nosotros', clave: 'nav.nosotros' },
  { ancla: 'servicios', clave: 'nav.servicios' },
  { ancla: 'galeria', clave: 'nav.galeria' },
];

export const ANCLA_INICIO = 'inicio';
export const ANCLA_CONTACTO = 'contacto';
export const ID_PANEL_NAVEGACION = 'cabecera-navegacion';

const SECCIONES_OBSERVADAS = [
  ANCLA_INICIO,
  'nosotros',
  'servicios',
  'galeria',
  'patrocinadores',
  ANCLA_CONTACTO,
] as const;

const UMBRALES = [0, 0.25, 0.5, 0.75, 1];
const CONSULTA_ESCRITORIO = '(min-width: 64rem)';

@Component({
  selector: 'app-cabecera',
  imports: [TranslatePipe, SelectorIdioma],
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cabecera {
  private readonly documento = inject(DOCUMENT);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly botonMenu = viewChild<ElementRef<HTMLButtonElement>>('botonMenu');

  protected readonly enlaces = ENLACES_NAVEGACION;
  protected readonly anclaInicio = ANCLA_INICIO;
  protected readonly anclaContacto = ANCLA_CONTACTO;
  protected readonly idPanel = ID_PANEL_NAVEGACION;

  protected readonly menuAbierto = signal(false);
  protected readonly seccionActiva = signal<string | null>(this.anclaDelHash());

  constructor() {
    const destroyRef = inject(DestroyRef);
    const ventana = this.documento.defaultView;

    const alPulsarTecla = (evento: KeyboardEvent): void => {
      if (evento.key === 'Escape' && this.menuAbierto()) {
        this.cerrarMenuYDevolverFoco();
      }
    };
    const alHacerClic = (evento: MouseEvent): void => {
      if (this.menuAbierto() && !this.anfitrion.nativeElement.contains(evento.target as Node)) {
        this.cerrarMenu();
      }
    };
    this.documento.addEventListener('keydown', alPulsarTecla);
    this.documento.addEventListener('click', alHacerClic);
    destroyRef.onDestroy(() => {
      this.documento.removeEventListener('keydown', alPulsarTecla);
      this.documento.removeEventListener('click', alHacerClic);
    });

    if (ventana) {
      // jsdom no implementa matchMedia.
      const escritorio =
        typeof ventana.matchMedia === 'function' ? ventana.matchMedia(CONSULTA_ESCRITORIO) : null;
      const alCambiarAncho = (evento: MediaQueryListEvent): void => {
        if (evento.matches) {
          this.cerrarMenu();
        }
      };
      escritorio?.addEventListener('change', alCambiarAncho);
      destroyRef.onDestroy(() => escritorio?.removeEventListener('change', alCambiarAncho));

      const alCambiarHash = (): void => this.seccionActiva.set(this.anclaDelHash());
      ventana.addEventListener('hashchange', alCambiarHash);
      destroyRef.onDestroy(() => ventana.removeEventListener('hashchange', alCambiarHash));
    }

    afterNextRender(() => this.observarSecciones(destroyRef));
  }

  protected alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  protected cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  protected cerrarMenuYDevolverFoco(): void {
    this.cerrarMenu();
    this.botonMenu()?.nativeElement.focus();
  }

  private anclaDelHash(): string | null {
    const ancla = (this.documento.defaultView?.location.hash ?? '').replace(/^#/, '');
    return this.enlaces.some((enlace) => enlace.ancla === ancla) ? ancla : null;
  }

  private observarSecciones(destroyRef: DestroyRef): void {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    const alturaCabecera = this.anfitrion.nativeElement.querySelector('header')?.offsetHeight ?? 0;
    const ratios = new Map<string, number>();

    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          ratios.set(entrada.target.id, entrada.isIntersecting ? entrada.intersectionRatio : 0);
        }
        let ganadora: string | null = null;
        let mayor = 0;
        for (const [id, ratio] of ratios) {
          if (ratio > mayor) {
            mayor = ratio;
            ganadora = id;
          }
        }
        if (ganadora !== null) {
          this.seccionActiva.set(
            this.enlaces.some((enlace) => enlace.ancla === ganadora) ? ganadora : null,
          );
        }
      },
      { rootMargin: `-${alturaCabecera}px 0px -60% 0px`, threshold: UMBRALES },
    );

    for (const id of SECCIONES_OBSERVADAS) {
      const seccion = this.documento.getElementById(id);
      if (seccion) {
        observador.observe(seccion);
      }
    }
    destroyRef.onDestroy(() => observador.disconnect());
  }
}
