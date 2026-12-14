import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ReproductorVideo } from '@shared/ui/componentes/reproductor-video/reproductor-video';

@Component({
  selector: 'app-inicio',
  imports: [TranslatePipe, ReproductorVideo],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Inicio {}
