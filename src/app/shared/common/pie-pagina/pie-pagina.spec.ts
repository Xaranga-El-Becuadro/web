import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { PiePagina } from './pie-pagina';

describe('PiePagina', () => {
  let fixture: ComponentFixture<PiePagina>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PiePagina],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(PiePagina);
    await fixture.whenStable();
  });

  it('renderiza el pie con el año actual', () => {
    const pie = (fixture.nativeElement as HTMLElement).querySelector('footer');

    expect(pie?.textContent).toContain(String(new Date().getFullYear()));
  });
});
