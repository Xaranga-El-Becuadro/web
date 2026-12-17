import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Idioma } from '@core/idioma/idioma';

@Component({
  selector: 'app-selector-idioma',
  imports: [TranslatePipe],
  templateUrl: './selector-idioma.html',
  styleUrl: './selector-idioma.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectorIdioma {
  protected readonly idioma = inject(Idioma);
}
