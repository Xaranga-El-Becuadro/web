import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Servicio } from './servicio';
import { SERVICIOS } from './servicio.data';

describe('Servicio', () => {
  let fixture: ComponentFixture<Servicio>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Servicio],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Servicio);
    await fixture.whenStable();
  });

  it('renderiza una tarjeta por servicio', () => {
    const tarjetas = (fixture.nativeElement as HTMLElement).querySelectorAll(
      'app-tarjeta-servicio',
    );

    expect(tarjetas.length).toBe(SERVICIOS.length);
  });
});
