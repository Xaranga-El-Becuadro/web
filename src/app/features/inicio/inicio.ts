import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { YoutubePlayer } from '@shared/ui/componentes/youtube-player/youtube-player';
import { VIDEO_INICIO } from './inicio.data';

@Component({
  selector: 'app-inicio',
  imports: [TranslatePipe, YoutubePlayer],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Inicio {
  protected readonly video = VIDEO_INICIO;
}
