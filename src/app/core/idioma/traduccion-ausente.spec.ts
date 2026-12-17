import { TestBed } from '@angular/core/testing';
import {
  provideMissingTranslationHandler,
  provideTranslateService,
  TranslateService,
} from '@ngx-translate/core';
import { TraduccionAusente } from './traduccion-ausente';

describe('TraduccionAusente', () => {
  let traductor: TranslateService;
  let aviso: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService({
          lang: 'es',
          fallbackLang: 'es',
          langs: ['es', 'ca'],
          missingTranslationHandler: provideMissingTranslationHandler(TraduccionAusente),
        }),
      ],
    });
    traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', { solo: { es: 'solo es' } });
    traductor.setTranslation('ca', {});
    traductor.use('ca');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('devuelve vacío y avisa con la clave si falta en los dos idiomas', () => {
    expect(traductor.instant('no.existe')).toBe('');
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining('no.existe'));
  });

  it('recurre al castellano sin avisar si la clave solo existe en es', () => {
    expect(traductor.instant('solo.es')).toBe('solo es');
    expect(aviso).not.toHaveBeenCalled();
  });
});
