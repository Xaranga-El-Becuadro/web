import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TarjetaServicio } from './componentes/tarjeta-servicio/tarjeta-servicio';
import { SERVICIOS } from '@core/config/servicios.config';
import { ESTILOS_MUSICALES } from './servicio.data';

@Component({
  selector: 'app-servicio',
  imports: [TranslatePipe, TarjetaServicio],
  templateUrl: './servicio.html',
  styleUrl: './servicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Servicio {
  protected readonly servicios = SERVICIOS;
  protected readonly estilos = ESTILOS_MUSICALES;
}
