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
      inicio: { videoTitulo: 'Vídeo de presentación' },
    });
    traductor.setTranslation('ca', {
      inicio: { videoTitulo: 'Vídeo de presentació' },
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

  it('muestra la miniatura del vídeo y no crea ningún iframe antes del clic', () => {
    expect(elemento.querySelector('app-youtube-player')).not.toBeNull();
    expect(elemento.querySelector('img')?.getAttribute('src')).toContain('/vi/VnJNlEfLjVQ/');
    expect(elemento.querySelector('app-placeholder')).toBeNull();
    expect(elemento.querySelector('iframe')).toBeNull();
  });
});
