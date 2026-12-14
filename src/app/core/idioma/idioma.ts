import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export const IDIOMAS_DISPONIBLES = ['es', 'ca'] as const;
export type CodigoIdioma = (typeof IDIOMAS_DISPONIBLES)[number];

export const IDIOMA_PREDETERMINADO: CodigoIdioma = 'es';
export const CLAVE_IDIOMA = 'xaranga.idioma';

@Injectable({ providedIn: 'root' })
export class Idioma {
  private readonly traductor = inject(TranslateService);
  private readonly documento = inject(DOCUMENT);

  private readonly idiomaActual = signal<CodigoIdioma>(this.leerGuardado());

  readonly actual = this.idiomaActual.asReadonly();
  readonly disponibles = IDIOMAS_DISPONIBLES;

  constructor() {
    this.aplicar(this.idiomaActual());
  }

  cambiar(codigo: CodigoIdioma): void {
    this.idiomaActual.set(codigo);
    this.aplicar(codigo);
    this.guardar(codigo);
  }

  private aplicar(codigo: CodigoIdioma): void {
    this.traductor.use(codigo);
    this.documento.documentElement.lang = codigo;
  }

  private leerGuardado(): CodigoIdioma {
    try {
      const guardado = localStorage.getItem(CLAVE_IDIOMA);
      return this.esIdiomaValido(guardado) ? guardado : IDIOMA_PREDETERMINADO;
    } catch {
      return IDIOMA_PREDETERMINADO;
    }
  }

  private guardar(codigo: CodigoIdioma): void {
    try {
      localStorage.setItem(CLAVE_IDIOMA, codigo);
    } catch {
      // Almacenamiento no disponible: el idioma solo se mantiene durante la sesión.
    }
  }

  private esIdiomaValido(valor: string | null): valor is CodigoIdioma {
    return IDIOMAS_DISPONIBLES.some((codigo) => codigo === valor);
  }
}
