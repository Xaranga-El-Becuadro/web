import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Servicio } from '../../servicio.model';

@Component({
  selector: 'app-tarjeta-servicio',
  imports: [TranslatePipe],
  templateUrl: './tarjeta-servicio.html',
  styleUrl: './tarjeta-servicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarjetaServicio {
  readonly servicio = input.required<Servicio>();
}
