import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Placeholder } from '@shared/ui/componentes/placeholder/placeholder';

@Component({
  selector: 'app-nosotros',
  imports: [TranslatePipe, Placeholder],
  templateUrl: './nosotros.html',
  styleUrl: './nosotros.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Nosotros {}
