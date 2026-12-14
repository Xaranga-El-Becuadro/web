import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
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

  it('se renderiza deshabilitado mientras no haya teléfono configurado', () => {
    const enlace = (fixture.nativeElement as HTMLElement).querySelector('a');

    expect(enlace).not.toBeNull();
    expect(enlace?.getAttribute('aria-disabled')).toBe('true');
    expect(enlace?.hasAttribute('href')).toBe(false);
  });
});
