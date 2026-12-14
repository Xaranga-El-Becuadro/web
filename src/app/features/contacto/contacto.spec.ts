import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Contacto } from './contacto';

describe('Contacto', () => {
  let fixture: ComponentFixture<Contacto>;
  let elemento: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Contacto],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Contacto);
    elemento = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('renderiza el formulario con sus campos etiquetados', () => {
    expect(elemento.querySelector('form')).not.toBeNull();
    expect(elemento.querySelectorAll('label').length).toBe(2);
  });

  it('marca los campos como tocados al enviar un formulario inválido', () => {
    const formulario = elemento.querySelector('form');

    formulario?.dispatchEvent(new Event('submit'));

    expect(fixture.componentInstance['formulario'].touched).toBe(true);
  });
});
