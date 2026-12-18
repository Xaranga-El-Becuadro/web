import { HttpClient } from '@angular/common/http';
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
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, map, of, switchMap } from 'rxjs';
import { idTiktokValido, PROPORCIONES, Proporcion } from '../../multimedia.model';
import { Placeholder } from '../placeholder/placeholder';

const URL_EMBED = 'https://www.tiktok.com/player/v1/';
const URL_VIDEO = 'https://www.tiktok.com/@/video/';
const URL_OEMBED = 'https://www.tiktok.com/oembed?url=';
const HOST_PORTADA = /(^|\.)(tiktok|tiktokcdn|tiktokcdn-us|tiktokcdn-eu)\.com$/;

/** Solo se acepta como portada una imagen `https` servida por TikTok. */
function portadaValida(url: unknown): string | null {
  if (typeof url !== 'string') {
    return null;
  }
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && HOST_PORTADA.test(hostname) ? url : null;
  } catch {
    return null;
  }
}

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
  private readonly http = inject(HttpClient);

  readonly videoId = input<string | null>(null);
  readonly titulo = input.required<string>();
  readonly miniatura = input<string | null>(null);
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

  /** Portada que TikTok publica por oEmbed; sin respuesta válida, `null`. */
  private readonly portadaTiktok = toSignal(
    toObservable(this.videoId).pipe(
      switchMap((id) => {
        if (!idTiktokValido(id)) {
          return of(null);
        }
        const url = `${URL_OEMBED}${encodeURIComponent(`${URL_VIDEO}${id}`)}`;
        return this.http.get<{ thumbnail_url?: unknown }>(url).pipe(
          map((respuesta) => portadaValida(respuesta?.thumbnail_url)),
          catchError(() => of(null)),
        );
      }),
    ),
    { initialValue: null },
  );

  /** La portada indicada o, si no hay, la de TikTok. */
  protected readonly origenMiniatura = computed(() => this.miniatura() ?? this.portadaTiktok());

  protected readonly miniaturaFallida = linkedSignal<string | null, boolean>({
    source: this.origenMiniatura,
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
