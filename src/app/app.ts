import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Idioma } from '@core/idioma/idioma';
import { Contacto } from '@features/contacto/contacto';
import { Galeria } from '@features/galeria/galeria';
import { Inicio } from '@features/inicio/inicio';
import { Nosotros } from '@features/nosotros/nosotros';
import { Patrocinador } from '@features/patrocinador/patrocinador';
import { Servicio } from '@features/servicio/servicio';
import { BotonWhatsapp } from '@shared/common/boton-whatsapp/boton-whatsapp';
import { Cabecera } from '@shared/common/cabecera/cabecera';
import { PiePagina } from '@shared/common/pie-pagina/pie-pagina';

@Component({
  selector: 'app-root',
  imports: [
    Cabecera,
    Inicio,
    Nosotros,
    Servicio,
    Galeria,
    Patrocinador,
    Contacto,
    PiePagina,
    BotonWhatsapp,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  // Se inyecta para inicializar el idioma (persistido) al arrancar la aplicación.
  private readonly idioma = inject(Idioma);
}
