import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PROPORCIONES, Proporcion } from '../../multimedia.model';

export type TipoPlaceholder = 'imagen' | 'video';

const PROPORCION_POR_TIPO: Record<TipoPlaceholder, Proporcion> = {
  imagen: PROPORCIONES.grupal,
  video: PROPORCIONES.video,
};

@Component({
  selector: 'app-placeholder',
  templateUrl: './placeholder.html',
  styleUrl: './placeholder.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--proporcion]': 'proporcionActual()' },
})
export class Placeholder {
  readonly tipo = input<TipoPlaceholder>('imagen');
  readonly descripcion = input<string | null>(null);
  readonly dimensiones = input<string | null>(null);
  readonly proporcion = input<Proporcion | null>(null);

  protected readonly proporcionActual = computed(
    () => this.proporcion() ?? PROPORCION_POR_TIPO[this.tipo()],
  );
}
