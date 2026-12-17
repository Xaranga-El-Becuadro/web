import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PROPORCIONES } from '@shared/ui/multimedia.model';
import { Imagen } from '@shared/ui/componentes/imagen/imagen';
import { Servicio } from '@core/config/servicios.config';

@Component({
  selector: 'app-tarjeta-servicio',
  imports: [TranslatePipe, Imagen],
  templateUrl: './tarjeta-servicio.html',
  styleUrl: './tarjeta-servicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarjetaServicio {
  readonly servicio = input.required<Servicio>();

  protected readonly proporcion = PROPORCIONES.servicio;
}
