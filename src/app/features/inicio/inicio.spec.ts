import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let fixture: ComponentFixture<Inicio>;
  let elemento: HTMLElement;
  let traductor: TranslateService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', {
      inicio: { presupuesto: 'Pide presupuesto', videoTitulo: 'Vídeo de presentación' },
    });
    traductor.setTranslation('ca', {
      inicio: { presupuesto: 'Demana pressupost', videoTitulo: 'Vídeo de presentació' },
    });
    fixture = TestBed.createComponent(Inicio);
    elemento = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('tiene un único h1 con el nombre de la xaranga', () => {
    const titulos = elemento.querySelectorAll('h1');

    expect(titulos).toHaveLength(1);
    expect(titulos[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('XARANGA EL BECUADRO');
  });

  it('enlaza el botón con #contacto y traduce su texto', async () => {
    const boton = () => elemento.querySelector<HTMLAnchorElement>('a[href="#contacto"]');

    expect(boton()?.textContent).toContain('Pide presupuesto');

    traductor.use('ca');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(boton()?.textContent).toContain('Demana pressupost');
  });

  it('muestra el placeholder del vídeo sin id y no crea ningún iframe', () => {
    expect(elemento.querySelector('app-youtube-player')).not.toBeNull();
    expect(elemento.querySelector('app-placeholder')).not.toBeNull();
    expect(elemento.querySelector('iframe')).toBeNull();
  });

  it('marca las salpicaduras como decorativas', () => {
    const salpicaduras = elemento.querySelectorAll('img.inicio__salpicadura');

    expect(salpicaduras).toHaveLength(2);
    for (const imagen of Array.from(salpicaduras)) {
      expect(imagen.getAttribute('alt')).toBe('');
      expect(imagen.getAttribute('aria-hidden')).toBe('true');
    }
  });
});
