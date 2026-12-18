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
import { idYoutubeValido, PROPORCIONES, Proporcion } from '../../multimedia.model';
import { Placeholder } from '../placeholder/placeholder';

const URL_EMBED = 'https://www.youtube-nocookie.com/embed/';
const URL_MINIATURA = 'https://i.ytimg.com/vi/';
const URL_VIDEO ='https://www.youtube.com/watch?v=';

@Component({
  selector: 'app-youtube-player',
  imports: [TranslatePipe, Placeholder],
  templateUrl: './youtube-player.html',
  styleUrl: './youtube-player.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--proporcion]': 'proporcion()' },
})
export class YoutubePlayer {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly injector = inject(Injector);

  readonly videoId = input<string | null>(null);
  readonly titulo = input.required<string>();
  readonly miniatura = input<string | null>(null);
  readonly proporcion = input<Proporcion>(PROPORCIONES.video);
  readonly autoplay = input(true);
  /** Miniatura visible al cargar la página: se pide sin esperar y con prioridad alta. */
  readonly prioritaria = input(false);

  private readonly iframe = viewChild<ElementRef<HTMLIFrameElement>>('iframe');

  /** Solo es `true` con un id de 11 caracteres válidos: nada más llega a las URL. */
  protected readonly idValido = computed(() => idYoutubeValido(this.videoId()));

  /** Se reinicia al cambiar el id, lo que destruye el iframe anterior. */
  protected readonly activado = linkedSignal<string | null, boolean>({
    source: this.videoId,
    computation: () => false,
  });

  /** La miniatura indicada o, si no hay, la que YouTube genera del propio vídeo. */
  protected readonly origenMiniatura = computed(() => {
    const id = this.videoId();
    return this.miniatura() ?? (idYoutubeValido(id) ? `${URL_MINIATURA}${id}/hqdefault.jpg` : null);
  });

  protected readonly miniaturaFallida = linkedSignal<string | null, boolean>({
    source: this.origenMiniatura,
    computation: () => false,
  });

  protected readonly urlIframe = computed<SafeResourceUrl | null>(() => {
    const id = this.videoId();
    if (!idYoutubeValido(id) || !this.activado()) {
      return null;
    }
    const autoplay = this.autoplay() ? '&autoplay=1' : '';
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `${URL_EMBED}${id}?rel=0&playsinline=1${autoplay}`,
    );
  });

  protected readonly urlEnlace = computed(() => {
    const id = this.videoId();
    return idYoutubeValido(id) ? `${URL_VIDEO}${id}` : null;
  });

  protected activar(): void {
    this.activado.set(true);
    afterNextRender(() => this.iframe()?.nativeElement.focus(), { injector: this.injector });
  }
}
