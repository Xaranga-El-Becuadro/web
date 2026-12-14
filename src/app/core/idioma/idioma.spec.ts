import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { CLAVE_IDIOMA, Idioma } from './idioma';

describe('Idioma', () => {
  function crear(): Idioma {
    TestBed.configureTestingModule({
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    });
    return TestBed.inject(Idioma);
  }

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = '';
  });

  it('usa castellano por defecto y actualiza el atributo lang', () => {
    const idioma = crear();

    expect(idioma.actual()).toBe('es');
    expect(document.documentElement.lang).toBe('es');
  });

  it('cambia de idioma, actualiza lang y lo persiste', () => {
    const idioma = crear();

    idioma.cambiar('ca');

    expect(idioma.actual()).toBe('ca');
    expect(document.documentElement.lang).toBe('ca');
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('ca');
  });

  it('recupera el idioma guardado', () => {
    localStorage.setItem(CLAVE_IDIOMA, 'ca');

    expect(crear().actual()).toBe('ca');
  });

  it('ignora valores guardados no válidos', () => {
    localStorage.setItem(CLAVE_IDIOMA, 'fr');

    expect(crear().actual()).toBe('es');
  });
});
