import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { CONTACTO_CONFIG } from '@core/config/contacto.config';
import { BotonWhatsapp } from './boton-whatsapp';

describe('BotonWhatsapp', () => {
  let fixture: ComponentFixture<BotonWhatsapp>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BotonWhatsapp],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(BotonWhatsapp);
    await fixture.whenStable();
  });

  it('enlaza al WhatsApp configurado en una pestaña nueva y no está deshabilitado', () => {
    const enlace = (fixture.nativeElement as HTMLElement).querySelector('a');

    expect(enlace?.getAttribute('href')).toBe(`https://wa.me/${CONTACTO_CONFIG.telefonoWhatsapp}`);
    expect(enlace?.hasAttribute('aria-disabled')).toBe(false);
    expect(enlace?.getAttribute('target')).toBe('_blank');
  });
});
