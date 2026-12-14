import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TipoPlaceholder = 'imagen' | 'video';

@Component({
  selector: 'app-placeholder',
  templateUrl: './placeholder.html',
  styleUrl: './placeholder.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Placeholder {
  readonly tipo = input<TipoPlaceholder>('imagen');
  readonly etiqueta = input.required<string>();
}
