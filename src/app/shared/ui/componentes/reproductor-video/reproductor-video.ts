import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Placeholder } from '../placeholder/placeholder';

@Component({
  selector: 'app-reproductor-video',
  imports: [Placeholder],
  templateUrl: './reproductor-video.html',
  styleUrl: './reproductor-video.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReproductorVideo {
  readonly origen = input<string | null>(null);
  readonly titulo = input.required<string>();
}
