import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import es from '../../../../public/i18n/es.json';
import ca from '../../../../public/i18n/ca.json';
import { Servicio } from './servicio';
import { SERVICIOS } from '@core/config/servicios.config';
import { ESTILOS_MUSICALES } from './servicio.data';

const buscar = (diccionario: object, clave: string): unknown =>
  clave
    .split('.')
    .reduce<unknown>(
      (nodo, parte) => (nodo as Record<string, unknown> | undefined)?.[parte],
      diccionario,
    );

describe('Servicio', () => {
  let fixture: ComponentFixture<Servicio>;

  const anfitrion = () => fixture.nativeElement as HTMLElement;
  const todos = (selector: string) => Array.from(anfitrion().querySelectorAll(selector));
  const texto = (elemento: Element | null) => elemento?.textContent?.trim();

  const configurar = async () => {
    await TestBed.configureTestingModule({
      imports: [Servicio],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    fixture = TestBed.createComponent(Servicio);
  };

  describe('con los datos reales', () => {
    beforeEach(async () => {
      await configurar();
      await fixture.whenStable();
    });

    it('se crea', () => {
      expect(fixture.componentInstance).toBeTruthy();
    });

    it('pinta un único h2 con el título en castellano y en valenciano', async () => {
      expect(todos('h2').map(texto)).toEqual(['¿Qué hacemos?']);

      await TestBed.inject(TranslateService).use('ca');
      await fixture.whenStable();

      expect(todos('h2').map(texto)).toEqual(['Què fem?']);
    });

    it('pinta una tarjeta por servicio, en el orden de los datos, con su nombre y descripción', () => {
      const tarjetas = todos('app-tarjeta-servicio');

      expect(tarjetas.length).toBe(SERVICIOS.length);
      SERVICIOS.forEach((servicio, i) => {
        expect(texto(tarjetas[i].querySelector('h3'))).toBe(buscar(es, servicio.claveNombre));
        expect(texto(tarjetas[i].querySelector('p'))).toBe(buscar(es, servicio.claveDescripcion));
      });
    });

    it('los nombres de los seis servicios son los esperados en castellano y valenciano', async () => {
      const nombres = () => todos('app-tarjeta-servicio h3').map(texto);

      expect(nombres()).toEqual([
        'Fallas',
        'Fiestas patronales',
        'Moros y Cristianos',
        'Semana Santa',
        'Despedidas',
        'Eventos privados',
      ]);

      await TestBed.inject(TranslateService).use('ca');
      await fixture.whenStable();

      expect(nombres()).toEqual([
        'Falles',
        'Festes patronals',
        'Moros i Cristians',
        'Setmana Santa',
        'Despedides',
        'Esdeveniments privats',
      ]);
    });

    it('las tarjetas no son interactivas', () => {
      expect(
        todos(
          'app-tarjeta-servicio a, app-tarjeta-servicio button, app-tarjeta-servicio [tabindex]',
        ),
      ).toEqual([]);
    });

    it('la rejilla usa l-grid--2-3 y la sección es negra (sin l-section--alt)', () => {
      expect(anfitrion().querySelector('.servicio__lista')?.classList).toContain('l-grid--2-3');
      expect(anfitrion().querySelector('section')?.classList).not.toContain('l-section--alt');
    });

    it('pinta los estilos en orden, traducidos y sin botones', async () => {
      const estilos = () => todos('.servicio__estilos li').map(texto);

      expect(estilos()).toEqual(ESTILOS_MUSICALES.map((e) => buscar(es, e.clave)));
      expect(todos('.servicio__estilos button, .servicio__estilos a')).toEqual([]);

      await TestBed.inject(TranslateService).use('ca');
      await fixture.whenStable();

      expect(estilos()).toEqual(ESTILOS_MUSICALES.map((e) => buscar(ca, e.clave)));
    });

    it('el h3 de estilos titula la lista con aria-labelledby', () => {
      const titulo = anfitrion().querySelector('h3#estilos-titulo');
      const lista = anfitrion().querySelector('.servicio__estilos');

      expect(texto(titulo)).toBe('¿Qué tocamos?');
      expect(lista?.getAttribute('aria-labelledby')).toBe('estilos-titulo');
      expect(anfitrion().querySelector('section')?.getAttribute('aria-labelledby')).toBe(
        'servicios-titulo',
      );
    });

    it('todas las claves de los datos existen en es y ca', () => {
      const claves = [
        ...SERVICIOS.flatMap((s) => [s.claveNombre, s.claveDescripcion, s.claveAlt]),
        ...ESTILOS_MUSICALES.map((e) => e.clave),
      ];

      for (const clave of claves) {
        for (const [idioma, diccionario] of [
          ['es', es],
          ['ca', ca],
        ] as const) {
          const valor = buscar(diccionario, clave);
          expect(typeof valor, `${idioma}: ${clave}`).toBe('string');
          expect((valor as string).trim().length, `${idioma}: ${clave}`).toBeGreaterThan(0);
        }
      }
    });

    it('los ids de servicio y de estilo son únicos', () => {
      expect(new Set(SERVICIOS.map((s) => s.id)).size).toBe(SERVICIOS.length);
      expect(new Set(ESTILOS_MUSICALES.map((e) => e.id)).size).toBe(ESTILOS_MUSICALES.length);
    });
  });

  describe('con colecciones vacías', () => {
    beforeEach(async () => {
      await configurar();
    });

    it('sin servicios no pinta la rejilla y mantiene el h2 y los estilos', async () => {
      Object.assign(fixture.componentInstance, { servicios: [] });
      await fixture.whenStable();

      expect(anfitrion().querySelector('.servicio__lista')).toBeNull();
      expect(todos('h2').length).toBe(1);
      expect(todos('.servicio__estilos li').length).toBe(ESTILOS_MUSICALES.length);
    });

    it('sin estilos no pinta el h3 ni la lista y mantiene las tarjetas', async () => {
      Object.assign(fixture.componentInstance, { estilos: [] });
      await fixture.whenStable();

      expect(anfitrion().querySelector('#estilos-titulo')).toBeNull();
      expect(anfitrion().querySelector('.servicio__estilos')).toBeNull();
      expect(todos('app-tarjeta-servicio').length).toBe(SERVICIOS.length);
    });
  });
});
