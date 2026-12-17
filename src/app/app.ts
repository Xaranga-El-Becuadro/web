import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Idioma } from '@core/idioma/idioma';
import { Seo } from '@core/seo/seo';
import { Contacto } from '@features/contacto/contacto';
import { Galeria } from '@features/galeria/galeria';
import { Inicio } from '@features/inicio/inicio';
import { Nosotros } from '@features/nosotros/nosotros';
import { Servicio } from '@features/servicio/servicio';
import { BotonWhatsapp } from '@shared/common/boton-whatsapp/boton-whatsapp';
import { Cabecera } from '@shared/common/cabecera/cabecera';
import { PiePagina } from '@shared/common/pie-pagina/pie-pagina';

@Component({
  selector: 'app-root',
  imports: [Cabecera, Inicio, Nosotros, Servicio, Galeria, Contacto, PiePagina, BotonWhatsapp],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  // Se inyecta para inicializar el idioma (persistido) al arrancar la aplicación.
  private readonly idioma = inject(Idioma);
  // Se inyecta para mantener título y descripción al cambiar de idioma.
  private readonly seo = inject(Seo);
}
