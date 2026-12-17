import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-pie-pagina',
  imports: [TranslatePipe],
  templateUrl: './pie-pagina.html',
  styleUrl: './pie-pagina.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiePagina {
  protected readonly anio = new Date().getFullYear();
}
