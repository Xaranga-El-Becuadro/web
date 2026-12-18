import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import es from '../../../../../../public/i18n/es.json';
import ca from '../../../../../../public/i18n/ca.json';
import { Servicio, SERVICIOS } from '@core/config/servicios.config';
import { TarjetaServicio } from './tarjeta-servicio';

describe('TarjetaServicio', () => {
  let fixture: ComponentFixture<TarjetaServicio>;

  const anfitrion = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TarjetaServicio],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    fixture = TestBed.createComponent(TarjetaServicio);
    fixture.componentRef.setInput('servicio', SERVICIOS[0]);
    await fixture.whenStable();
  });

  const pintar = async (servicio: Servicio) => {
    fixture.componentRef.setInput('servicio', servicio);
    await fixture.whenStable();
  };

  it('se crea', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('pinta el nombre en h3 y la descripción traducidos', () => {
    expect(anfitrion().querySelector('h3')?.textContent?.trim()).toBe('Fallas');
    expect(anfitrion().querySelector('p')?.textContent?.trim()).toBe(
      es.servicios.items.fallas.descripcion,
    );
  });

  it('con imagen pinta un img diferido con su src y su alt traducido', () => {
    const img = anfitrion().querySelector('img');

    expect(img).not.toBeNull();
    expect(img?.getAttribute('loading')).toBe('lazy');
    expect(img?.getAttribute('src')).toBe('/images/servicios/fallas.webp');
    expect(img?.getAttribute('alt')).toBe(es.servicios.items.fallas.alt);
  });

  it('sin imagen pinta el placeholder y ningún img', async () => {
    const sinImagen: Servicio = {
      id: 'x',
      claveNombre: SERVICIOS[0].claveNombre,
      claveDescripcion: SERVICIOS[0].claveDescripcion,
      claveAlt: SERVICIOS[0].claveAlt,
    };
    await pintar(sinImagen);

    expect(anfitrion().querySelector('img')).toBeNull();
    expect(anfitrion().querySelector('app-placeholder')).not.toBeNull();
  });

  it('con una imagen rota pinta el placeholder', async () => {
    anfitrion().querySelector('img')?.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(anfitrion().querySelector('img')).toBeNull();
    expect(anfitrion().querySelector('app-placeholder')).not.toBeNull();
  });

  it('no es interactiva: sin enlaces, botones ni elementos enfocables', () => {
    expect(anfitrion().querySelector('a, button, [tabindex], input')).toBeNull();
  });

  it('cambia de idioma sin recargar', async () => {
    await TestBed.inject(TranslateService).use('ca');
    await fixture.whenStable();

    expect(anfitrion().querySelector('h3')?.textContent?.trim()).toBe('Falles');
    expect(anfitrion().querySelector('img')?.getAttribute('alt')).toBe(
      ca.servicios.items.fallas.alt,
    );
  });
});
