import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Nosotros } from './nosotros';

describe('Nosotros', () => {
  let fixture: ComponentFixture<Nosotros>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Nosotros],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Nosotros);
    await fixture.whenStable();
  });

  it('renderiza el encabezado de la sección', () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('h2')).not.toBeNull();
  });
});
