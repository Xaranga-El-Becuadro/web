import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SelectorIdioma } from '../selector-idioma/selector-idioma';

export const ENLACES_NAVEGACION = [
  { ancla: 'inicio', clave: 'nav.inicio' },
  { ancla: 'nosotros', clave: 'nav.nosotros' },
  { ancla: 'servicios', clave: 'nav.servicios' },
  { ancla: 'galeria', clave: 'nav.galeria' },
  { ancla: 'patrocinadores', clave: 'nav.patrocinadores' },
  { ancla: 'contacto', clave: 'nav.contacto' },
] as const;

@Component({
  selector: 'app-cabecera',
  imports: [TranslatePipe, SelectorIdioma],
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cabecera {
  protected readonly enlaces = ENLACES_NAVEGACION;
}
