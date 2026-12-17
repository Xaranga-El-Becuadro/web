import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ImagenVisor } from '../../multimedia.model';

/** Desplazamiento horizontal mínimo, en px, para que un gesto cuente como deslizamiento. */
const UMBRAL_SWIPE = 50;

@Component({
  selector: 'app-visor-imagen',
  imports: [TranslatePipe],
  templateUrl: './visor-imagen.html',
  styleUrl: './visor-imagen.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisorImagen {
  private readonly documento = inject(DOCUMENT);

  readonly imagenes = input<readonly ImagenVisor[]>([]);
  /** Índice de la imagen con la que abre si `abrir()` no recibe otro. */
  readonly indice = input(0);
  readonly cerrado = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected readonly abierto = signal(false);
  protected readonly actual = signal(0);
  protected readonly imagenActual = computed(() => this.imagenes()[this.actual()] ?? null);
  protected readonly variasImagenes = computed(() => this.imagenes().length > 1);

  private overflowPrevio = '';
  private disparador: HTMLElement | null = null;
  private inicioToque: { x: number; y: number } | null = null;
  private deslizado = false;

  /** Un único listener, que solo existe mientras el visor está abierto. */
  private readonly alPulsarTecla = (evento: KeyboardEvent): void => {
    if (!this.variasImagenes()) {
      return;
    }
    if (evento.key === 'ArrowRight') {
      this.siguiente();
    } else if (evento.key === 'ArrowLeft') {
      this.anterior();
    }
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.liberar());
  }

  abrir(indice?: number, disparador?: HTMLElement): void {
    const total = this.imagenes().length;
    if (total === 0 || this.abierto()) {
      return;
    }
    this.actual.set(this.normalizar(indice ?? this.indice(), total));
    this.disparador = disparador ?? this.elementoActivo();

    const raiz = this.documento.documentElement;
    this.overflowPrevio = raiz.style.overflow;
    raiz.style.overflow = 'hidden';
    this.documento.addEventListener('keydown', this.alPulsarTecla);

    this.abierto.set(true);
    this.dialogo().nativeElement.showModal();
  }

  cerrar(): void {
    if (!this.abierto()) {
      return;
    }
    this.liberar();
    this.dialogo().nativeElement.close();
    const disparador = this.disparador;
    this.disparador = null;
    if (disparador?.isConnected) {
      disparador.focus();
    }
    this.cerrado.emit();
  }

  protected siguiente(): void {
    this.actual.update((i) => (i + 1) % this.imagenes().length);
  }

  protected anterior(): void {
    const total = this.imagenes().length;
    this.actual.update((i) => (i - 1 + total) % total);
  }

  /** `Escape` dispara `cancel`: se cierra por el mismo camino que el botón. */
  protected alCancelar(evento: Event): void {
    evento.preventDefault();
    this.cerrar();
  }

  protected alIniciarToque(evento: PointerEvent): void {
    this.deslizado = false;
    this.inicioToque = evento.isPrimary ? { x: evento.clientX, y: evento.clientY } : null;
  }

  /** Un deslizamiento horizontal de al menos `UMBRAL_SWIPE` cambia de imagen de forma circular. */
  protected alTerminarToque(evento: PointerEvent): void {
    const inicio = this.inicioToque;
    this.inicioToque = null;
    if (!inicio || !this.variasImagenes()) {
      return;
    }
    const dx = evento.clientX - inicio.x;
    const dy = evento.clientY - inicio.y;
    if (Math.abs(dx) < UMBRAL_SWIPE || Math.abs(dx) <= Math.abs(dy)) {
      return;
    }
    this.deslizado = true;
    if (dx < 0) {
      this.siguiente();
    } else {
      this.anterior();
    }
  }

  protected alCancelarToque(): void {
    this.inicioToque = null;
  }

  /** Cierra solo si el clic cae en el propio `<dialog>` (el fondo), no en la imagen ni los botones. */
  protected alPulsar(evento: MouseEvent): void {
    if (this.deslizado) {
      this.deslizado = false;
      return;
    }
    if (evento.target === this.dialogo().nativeElement) {
      this.cerrar();
    }
  }

  /** Devuelve el scroll a la página y retira el listener de teclado; es idempotente. */
  private liberar(): void {
    if (!this.abierto()) {
      return;
    }
    this.abierto.set(false);
    this.documento.removeEventListener('keydown', this.alPulsarTecla);
    this.documento.documentElement.style.overflow = this.overflowPrevio;
  }

  private normalizar(indice: number, total: number): number {
    return Number.isInteger(indice) ? Math.min(Math.max(indice, 0), total - 1) : 0;
  }

  private elementoActivo(): HTMLElement | null {
    const activo = this.documento.activeElement;
    return activo instanceof HTMLElement ? activo : null;
  }
}
