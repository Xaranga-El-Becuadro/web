import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PROPORCIONES, Proporcion } from '../../multimedia.model';
import { Placeholder } from '../placeholder/placeholder';

export type AjusteImagen = 'cover' | 'contain';
export type EstadoImagen = 'cargando' | 'cargada' | 'error';

@Component({
  selector: 'app-imagen',
  imports: [TranslatePipe, Placeholder],
  templateUrl: './imagen.html',
  styleUrl: './imagen.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--proporcion]': 'proporcion()' },
})
export class Imagen {
  readonly origen = input<string | null>(null);
  readonly alt = input.required<string>();
  readonly proporcion = input<Proporcion>(PROPORCIONES.horizontal);
  readonly ajuste = input<AjusteImagen>('cover');
  readonly prioridad = input(false);
  readonly ampliable = input(false);
  readonly ampliar = output<void>();

  /** Vuelve a `cargando` cada vez que cambia `origen`, para reintentar tras un error. */
  protected readonly estado = linkedSignal<string | null, EstadoImagen>({
    source: this.origen,
    computation: () => 'cargando',
  });

  protected readonly mostrarImagen = computed(() => !!this.origen() && this.estado() !== 'error');
  protected readonly mostrarAmpliar = computed(
    () => this.ampliable() && this.estado() === 'cargada',
  );

  protected marcar(estado: EstadoImagen): void {
    this.estado.set(estado);
  }
}
