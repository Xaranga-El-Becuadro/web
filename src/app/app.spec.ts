import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { App } from './app';

describe('App', () => {
  let elemento: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    elemento = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('renderiza cabecera, las seis secciones, pie y botón de WhatsApp', () => {
    const selectores = [
      'app-cabecera',
      'main app-inicio#inicio',
      'main app-nosotros#nosotros',
      'main app-servicio#servicios',
      'main app-galeria#galeria',
      'main app-patrocinador#patrocinadores',
      'main app-contacto#contacto',
      'app-pie-pagina',
      'app-boton-whatsapp',
    ];

    for (const selector of selectores) {
      expect(elemento.querySelector(selector), selector).not.toBeNull();
    }
  });
});
