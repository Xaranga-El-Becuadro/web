import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Imagen } from '@shared/ui/componentes/imagen/imagen';
import { VisorImagen } from '@shared/ui/dialogos/visor-imagen/visor-imagen';
import { ImagenVisor, PROPORCIONES } from '@shared/ui/multimedia.model';

/** Ruta de la foto de grupo. */
const FOTO_GRUPO: string | null = '/images/nosotros/02-grupo.webp';

@Component({
  selector: 'app-nosotros',
  imports: [TranslatePipe, Imagen, VisorImagen],
  templateUrl: './nosotros.html',
  styleUrl: './nosotros.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Nosotros {
  private readonly traductor = inject(TranslateService);

  readonly foto = input<string | null>(FOTO_GRUPO);

  protected readonly proporcion = PROPORCIONES.grupal;

  private readonly visor = viewChild.required(VisorImagen);
  private readonly alt = toSignal(this.traductor.stream('nosotros.imagenAlt'), {
    initialValue: '',
  });

  protected readonly imagenesVisor = computed<ImagenVisor[]>(() => {
    const origen = this.foto();
    return origen ? [{ origen, alt: this.alt() }] : [];
  });

  protected ampliar(): void {
    this.visor().abrir(0);
  }
}
