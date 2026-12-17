import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { Idioma } from '@core/idioma/idioma';
import es from '../../../../../public/i18n/es.json';
import ca from '../../../../../public/i18n/ca.json';
import { SelectorIdioma } from './selector-idioma';

describe('SelectorIdioma', () => {
  let fixture: ComponentFixture<SelectorIdioma>;
  let elemento: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SelectorIdioma],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(SelectorIdioma);
    elemento = fixture.nativeElement as HTMLElement;
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    await fixture.whenStable();
  });

  it('muestra un botón por idioma', () => {
    expect(elemento.querySelectorAll('button').length).toBe(2);
  });

  it('cambia el idioma al pulsar un botón', async () => {
    const botones = elemento.querySelectorAll('button');

    botones[1].click();
    await fixture.whenStable();

    expect(TestBed.inject(Idioma).actual()).toBe('ca');
    expect(botones[1].getAttribute('aria-pressed')).toBe('true');
    expect(botones[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('muestra los textos visibles ES y VAL', () => {
    const botones = elemento.querySelectorAll('button');

    expect(botones[0].textContent?.trim()).toBe('ES');
    expect(botones[1].textContent?.trim()).toBe('VAL');
  });

  it('da a cada botón un nombre accesible que contiene el texto visible', () => {
    const botones = elemento.querySelectorAll('button');

    expect(botones[0].getAttribute('aria-label')).toBe('ES, Castellano');
    expect(botones[1].getAttribute('aria-label')).toBe('VAL, Valencià');
  });

  it('marca el lang de cada botón', () => {
    const botones = elemento.querySelectorAll('button');

    expect(botones[0].getAttribute('lang')).toBe('es');
    expect(botones[1].getAttribute('lang')).toBe('ca');
  });

  it('usa botones nativos de tipo button', () => {
    elemento.querySelectorAll('button').forEach((boton) => {
      expect(boton.tagName).toBe('BUTTON');
      expect(boton.getAttribute('type')).toBe('button');
    });
  });
});
