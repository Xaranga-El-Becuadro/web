import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { CONTACTO_CONFIG } from '@core/config/contacto.config';

@Component({
  selector: 'app-boton-whatsapp',
  imports: [TranslatePipe],
  templateUrl: './boton-whatsapp.html',
  styleUrl: './boton-whatsapp.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotonWhatsapp {
  /** Sin teléfono configurado el botón se muestra deshabilitado y sin enlace. */
  protected readonly enlace = computed(() =>
    CONTACTO_CONFIG.telefonoWhatsapp ? `https://wa.me/${CONTACTO_CONFIG.telefonoWhatsapp}` : null,
  );
}
