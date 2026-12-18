import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, of } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { REDES_SOCIALES } from '@core/config/redes-sociales.config';
import { Imagen } from '@shared/ui/componentes/imagen/imagen';
import { TiktokPlayer } from '@shared/ui/componentes/tiktok-player/tiktok-player';
import { YoutubePlayer } from '@shared/ui/componentes/youtube-player/youtube-player';
import { VisorImagen } from '@shared/ui/dialogos/visor-imagen/visor-imagen';
import { ImagenVisor, PROPORCIONES } from '@shared/ui/multimedia.model';
import { ELEMENTOS_GALERIA } from './galeria.data';
import { ElementoGaleria, FiltroGaleria } from './galeria.model';

/** Cuántos elementos se muestran al inicio y cuántos suma cada «Ver más». */
const PASO = 4;

@Component({
  selector: 'app-galeria',
  imports: [TranslatePipe, Imagen, YoutubePlayer, TiktokPlayer, VisorImagen],
  templateUrl: './galeria.html',
  styleUrl: './galeria.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Galeria {
  private readonly traductor = inject(TranslateService);
  private readonly injector = inject(Injector);

  protected readonly filtros: readonly FiltroGaleria[] = ['todo', 'imagen', 'video'];
  protected readonly proporciones = PROPORCIONES;

  protected readonly filtro = signal<FiltroGaleria>('todo');
  protected readonly cantidad = signal(PASO);

  protected readonly filtrados = computed<readonly ElementoGaleria[]>(() => {
    const filtro = this.filtro();
    const elementos: readonly ElementoGaleria[] = ELEMENTOS_GALERIA;
    return filtro === 'todo' ? elementos : elementos.filter((el) => el.tipo === filtro);
  });
  protected readonly visibles = computed(() => this.filtrados().slice(0, this.cantidad()));
  protected readonly hayMas = computed(() => this.filtrados().length > this.cantidad());
  protected readonly anuncio = computed(() => ({
    visibles: this.visibles().length,
    total: this.filtrados().length,
  }));

  protected readonly instagramUrl = computed<string | null>(
    () => REDES_SOCIALES.find((red) => red.id === 'instagram')?.url || null,
  );
  protected readonly tiktokUrl = computed<string | null>(
    () => REDES_SOCIALES.find((red) => red.id === 'tiktok')?.url || null,
  );
  protected readonly hayRedes = computed(() => !!this.instagramUrl() || !!this.tiktokUrl());

  private readonly lista = viewChild.required<ElementRef<HTMLElement>>('lista');
  private readonly visor = viewChild.required(VisorImagen);
  private readonly alts = toSignal(this.altsTraducidos(), {
    initialValue: {} as Record<string, string>,
  });

  /** Fotos con `ruta` de lo visible: lo único que navega el visor. */
  private readonly fotosAmpliables = computed(() =>
    this.visibles().flatMap((el) => (el.tipo === 'imagen' && el.ruta ? [el] : [])),
  );

  protected readonly imagenesVisor = computed<ImagenVisor[]>(() =>
    this.fotosAmpliables().map((foto) => ({
      origen: foto.ruta as string,
      alt: this.alts()[foto.claveAlt] ?? '',
    })),
  );

  protected cambiarFiltro(filtro: FiltroGaleria): void {
    this.filtro.set(filtro);
    this.cantidad.set(PASO);
  }

  protected verMas(): void {
    const previos = this.visibles().length;
    this.cantidad.update((n) => n + PASO);
    if (!this.hayMas()) {
      // El botón desaparece: el foco pasa al primer elemento nuevo para no perderlo.
      afterNextRender(() => this.enfocar(previos), { injector: this.injector });
    }
  }

  protected ampliar(id: string): void {
    const indice = this.fotosAmpliables().findIndex((foto) => foto.id === id);
    if (indice >= 0) {
      this.visor().abrir(indice);
    }
  }

  /** `stream` falla sin claves, así que una colección sin fotos emite un objeto vacío. */
  private altsTraducidos(): Observable<Record<string, string>> {
    const claves = ELEMENTOS_GALERIA.flatMap((el) => (el.tipo === 'imagen' ? [el.claveAlt] : []));
    return claves.length ? this.traductor.stream(claves) : of({});
  }

  private enfocar(indice: number): void {
    const item = this.lista().nativeElement.children.item(indice);
    if (item instanceof HTMLElement) {
      (item.querySelector<HTMLElement>('button, a') ?? item).focus();
    }
  }
}
