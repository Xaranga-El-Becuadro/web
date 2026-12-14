import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Galeria } from './galeria';
import { ELEMENTOS_GALERIA } from './galeria.data';

describe('Galeria', () => {
  let fixture: ComponentFixture<Galeria>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Galeria],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Galeria);
    await fixture.whenStable();
  });

  it('renderiza un elemento por entrada de datos', () => {
    const elementos = (fixture.nativeElement as HTMLElement).querySelectorAll('li');

    expect(elementos.length).toBe(ELEMENTOS_GALERIA.length);
  });
});
