import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Placeholder } from '@shared/ui/componentes/placeholder/placeholder';
import { ReproductorVideo } from '@shared/ui/componentes/reproductor-video/reproductor-video';
import { ELEMENTOS_GALERIA } from './galeria.data';

@Component({
  selector: 'app-galeria',
  imports: [TranslatePipe, Placeholder, ReproductorVideo],
  templateUrl: './galeria.html',
  styleUrl: './galeria.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Galeria {
  protected readonly elementos = ELEMENTOS_GALERIA;
}
