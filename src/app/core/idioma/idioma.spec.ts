import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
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

  afterEach(() => {
    vi.restoreAllMocks();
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

  it('usa castellano si el valor guardado está vacío', () => {
    localStorage.setItem(CLAVE_IDIOMA, '');

    expect(crear().actual()).toBe('es');
  });

  it('usa castellano si leer el almacenamiento lanza', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });

    expect(crear().actual()).toBe('es');
  });

  it('cambia de idioma aunque guardar en el almacenamiento lance', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const idioma = crear();

    expect(() => idioma.cambiar('ca')).not.toThrow();
    expect(idioma.actual()).toBe('ca');
  });

  it('deja lang correcto al cambiar a ca y volver a es', () => {
    const idioma = crear();

    idioma.cambiar('ca');
    expect(document.documentElement.lang).toBe('ca');
    idioma.cambiar('es');
    expect(document.documentElement.lang).toBe('es');
  });

  it('recurre al castellano para las claves que faltan en valenciano', () => {
    const idioma = crear();
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', { a: 'texto es', b: 'solo es' });
    traductor.setTranslation('ca', { a: 'text ca' });

    idioma.cambiar('ca');

    expect(traductor.instant('a')).toBe('text ca');
    expect(traductor.instant('b')).toBe('solo es');
  });
});
