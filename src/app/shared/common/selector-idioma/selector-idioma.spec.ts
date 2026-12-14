import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Idioma } from '@core/idioma/idioma';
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
});
