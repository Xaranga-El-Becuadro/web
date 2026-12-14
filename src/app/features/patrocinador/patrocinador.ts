import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PATROCINADORES } from './patrocinador.data';

@Component({
  selector: 'app-patrocinador',
  imports: [TranslatePipe],
  templateUrl: './patrocinador.html',
  styleUrl: './patrocinador.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Patrocinador {
  protected readonly patrocinadores = PATROCINADORES;
}
