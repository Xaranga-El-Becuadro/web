import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Imagen } from '@shared/ui/componentes/imagen/imagen';
import { YoutubePlayer } from '@shared/ui/componentes/youtube-player/youtube-player';
import { ELEMENTOS_GALERIA } from './galeria.data';

@Component({
  selector: 'app-galeria',
  imports: [TranslatePipe, Imagen, YoutubePlayer],
  templateUrl: './galeria.html',
  styleUrl: './galeria.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Galeria {
  protected readonly elementos = ELEMENTOS_GALERIA;
}
