import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Cabecera } from './cabecera';

describe('Cabecera', () => {
  let fixture: ComponentFixture<Cabecera>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cabecera],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Cabecera);
    await fixture.whenStable();
  });

  it('enlaza con las seis secciones mediante anclas', () => {
    const hrefs = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('nav a'),
    ).map((enlace) => enlace.getAttribute('href'));

    expect(hrefs).toEqual([
      '#inicio',
      '#nosotros',
      '#servicios',
      '#galeria',
      '#patrocinadores',
      '#contacto',
    ]);
  });

  it('incluye el selector de idioma', () => {
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('app-selector-idioma'),
    ).not.toBeNull();
  });
});
