import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { SERVICIOS } from '../../servicio.data';
import { TarjetaServicio } from './tarjeta-servicio';

describe('TarjetaServicio', () => {
  let fixture: ComponentFixture<TarjetaServicio>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TarjetaServicio],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(TarjetaServicio);
    fixture.componentRef.setInput('servicio', SERVICIOS[0]);
    await fixture.whenStable();
  });

  it('renderiza título y descripción', () => {
    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h3')).not.toBeNull();
    expect(elemento.querySelector('p')).not.toBeNull();
  });
});
