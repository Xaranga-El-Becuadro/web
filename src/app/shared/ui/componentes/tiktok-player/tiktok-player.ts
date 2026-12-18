import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TranslatePipe } from '@ngx-translate/core';
import { idTiktokValido, PROPORCIONES, Proporcion } from '../../multimedia.model';
import { Placeholder } from '../placeholder/placeholder';

const URL_EMBED = 'https://www.tiktok.com/player/v1/';
const URL_VIDEO = 'https://www.tiktok.com/@/video/';

@Component({
  selector: 'app-tiktok-player',
  imports: [TranslatePipe, Placeholder],
  templateUrl: './tiktok-player.html',
  styleUrl: './tiktok-player.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--proporcion]': 'proporcion()' },
})
export class TiktokPlayer {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly injector = inject(Injector);

  readonly videoId = input<string | null>(null);
  readonly titulo = input.required<string>();
  readonly proporcion = input<Proporcion>(PROPORCIONES.vertical);
  readonly autoplay = input(true);

  private readonly iframe = viewChild<ElementRef<HTMLIFrameElement>>('iframe');

  /** Solo es `true` con un id numérico válido: nada más llega a las URL. */
  protected readonly idValido = computed(() => idTiktokValido(this.videoId()));

  /** Se reinicia al cambiar el id, lo que destruye el iframe anterior. */
  protected readonly activado = linkedSignal<string | null, boolean>({
    source: this.videoId,
    computation: () => false,
  });

  protected readonly urlIframe = computed<SafeResourceUrl | null>(() => {
    const id = this.videoId();
    if (!idTiktokValido(id) || !this.activado()) {
      return null;
    }
    const autoplay = this.autoplay() ? '&autoplay=1' : '';
    return this.sanitizer.bypassSecurityTrustResourceUrl(`${URL_EMBED}${id}?rel=0${autoplay}`);
  });

  protected readonly urlEnlace = computed(() => {
    const id = this.videoId();
    return idTiktokValido(id) ? `${URL_VIDEO}${id}` : null;
  });

  protected activar(): void {
    this.activado.set(true);
    afterNextRender(() => this.iframe()?.nativeElement.focus(), { injector: this.injector });
  }
}
