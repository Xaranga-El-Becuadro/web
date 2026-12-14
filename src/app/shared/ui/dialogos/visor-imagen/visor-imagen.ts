import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-visor-imagen',
  templateUrl: './visor-imagen.html',
  styleUrl: './visor-imagen.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisorImagen {
  readonly origen = input.required<string>();
  readonly descripcion = input.required<string>();
  readonly etiquetaCerrar = input.required<string>();
  readonly cerrar = output<void>();
}
