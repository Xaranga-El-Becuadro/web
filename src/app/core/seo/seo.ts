import { effect, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { SEO_CONFIG } from '@core/config/seo.config';
import { Idioma } from '@core/idioma/idioma';

const CLAVES = ['seo.titulo', 'seo.descripcion', 'seo.imagenAlt'];

/**
 * Mantiene título y descripción al cambiar de idioma. El entorno, `robots`,
 * `canonical` y la imagen ya vienen en el HTML generado en la compilación.
 */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly idioma = inject(Idioma);
  private readonly traductor = inject(TranslateService);
  private readonly titulo = inject(Title);
  private readonly meta = inject(Meta);

  private suscripcion?: Subscription;

  constructor() {
    effect((alLimpiar) => {
      const codigo = this.idioma.actual();
      this.suscripcion?.unsubscribe();
      this.suscripcion = this.traductor.get(CLAVES).subscribe((textos) => {
        this.actualizar(codigo, textos);
      });
      alLimpiar(() => this.suscripcion?.unsubscribe());
    });
  }

  private actualizar(
    codigo: keyof typeof SEO_CONFIG.idiomas,
    textos: Record<string, string>,
  ): void {
    const titulo = textos['seo.titulo'];
    const descripcion = textos['seo.descripcion'];

    this.titulo.setTitle(titulo);
    this.meta.updateTag({ name: 'description', content: descripcion });
    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: descripcion });
    this.meta.updateTag({ name: 'twitter:title', content: titulo });
    this.meta.updateTag({ name: 'twitter:description', content: descripcion });
    this.meta.updateTag({ property: 'og:locale', content: SEO_CONFIG.idiomas[codigo].ogLocale });
    if (this.meta.getTag("name='twitter:image:alt'")) {
      this.meta.updateTag({ name: 'twitter:image:alt', content: textos['seo.imagenAlt'] });
    }
  }
}
