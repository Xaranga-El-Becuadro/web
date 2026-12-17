import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { Idioma } from '@core/idioma/idioma';
import { Seo } from './seo';

const TEXTOS = {
  es: { titulo: 'Título ES', descripcion: 'Descripción ES', imagenAlt: 'Alt ES' },
  ca: { titulo: 'Títol CA', descripcion: 'Descripció CA', imagenAlt: 'Alt CA' },
};

function meta(selector: string): HTMLMetaElement[] {
  return Array.from(document.head.querySelectorAll<HTMLMetaElement>(`meta[${selector}]`));
}

function contenido(selector: string): string | undefined {
  return meta(selector)[0]?.content;
}

describe('Seo', () => {
  let idioma: Idioma;

  beforeEach(() => {
    localStorage.clear();
    document.title = 'Base';
    document.head.innerHTML = `
      <meta name="robots" content="noindex, nofollow">
      <link rel="canonical" href="https://xarangaelbecuadro.com/">
      <meta name="description" content="Base">
      <meta property="og:title" content="Base">
      <meta property="og:description" content="Base">
      <meta property="og:locale" content="es_ES">
      <meta name="twitter:title" content="Base">
      <meta name="twitter:description" content="Base">
      <meta name="twitter:image:alt" content="Base">`;
    TestBed.configureTestingModule({
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    });
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', { seo: TEXTOS.es });
    traductor.setTranslation('ca', { seo: TEXTOS.ca });
    idioma = TestBed.inject(Idioma);
    TestBed.inject(Seo);
    TestBed.tick();
  });

  it('pone título y etiquetas en castellano', () => {
    expect(document.title).toBe('Título ES');
    expect(contenido('name="description"')).toBe('Descripción ES');
    expect(contenido('property="og:title"')).toBe('Título ES');
    expect(contenido('name="twitter:description"')).toBe('Descripción ES');
    expect(contenido('property="og:locale"')).toBe('es_ES');
    expect(contenido('name="twitter:image:alt"')).toBe('Alt ES');
  });

  it('cambia título y etiquetas al cambiar de idioma', () => {
    idioma.cambiar('ca');
    TestBed.tick();

    expect(document.title).toBe('Títol CA');
    expect(contenido('name="description"')).toBe('Descripció CA');
    expect(contenido('property="og:description"')).toBe('Descripció CA');
    expect(contenido('name="twitter:title"')).toBe('Títol CA');
    expect(contenido('property="og:locale"')).toBe('ca_ES');
    expect(contenido('name="twitter:image:alt"')).toBe('Alt CA');
  });

  it('no duplica etiquetas tras varios cambios', () => {
    for (const codigo of ['ca', 'es', 'ca', 'es'] as const) {
      idioma.cambiar(codigo);
      TestBed.tick();
    }

    for (const selector of [
      'name="description"',
      'property="og:title"',
      'property="og:description"',
      'name="twitter:title"',
      'name="twitter:description"',
      'property="og:locale"',
    ]) {
      expect(meta(selector), selector).toHaveLength(1);
    }
    expect(document.title).toBe('Título ES');
  });

  it('no toca robots ni canonical', () => {
    idioma.cambiar('ca');
    TestBed.tick();

    expect(contenido('name="robots"')).toBe('noindex, nofollow');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://xarangaelbecuadro.com/',
    );
  });

  it('no crea twitter:image:alt si el HTML no trae imagen', () => {
    document.head.querySelector('meta[name="twitter:image:alt"]')?.remove();

    idioma.cambiar('ca');
    TestBed.tick();

    expect(meta('name="twitter:image:alt"')).toHaveLength(0);
  });
});
