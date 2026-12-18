import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import es from '../../../../public/i18n/es.json';
import ca from '../../../../public/i18n/ca.json';
import { REDES_SOCIALES } from '@core/config/redes-sociales.config';
import { Galeria } from './galeria';
import { ELEMENTOS_GALERIA } from './galeria.data';
import { ElementoGaleria } from './galeria.model';

// Datos de prueba aislados: el componente lee estos arrays, que cada test sustituye a su medida
// y `afterEach` restaura. `vi.mock` no admite imports relativos con el builder de Angular.
const datos = ELEMENTOS_GALERIA as unknown as ElementoGaleria[];
const redes = REDES_SOCIALES as unknown as { id: string; url: string }[];
const DATOS_ORIGINALES = [...datos];
const REDES_ORIGINALES = [...redes];

const foto = (n: number, ruta?: string): ElementoGaleria => ({
  id: `foto-${n}`,
  tipo: 'imagen',
  claveAlt: `galeria.fotos.actuacion0${n}`,
  ...(ruta ? { ruta } : {}),
});
const video = (id: string): ElementoGaleria => ({
  id,
  tipo: 'video',
  idYoutube: 'k0BMZufJfhw',
  claveTitulo: 'galeria.videoConcurso',
});

const SEIS_FOTOS_Y_VIDEO = [foto(1), foto(2), video('video-a'), foto(3), foto(4), foto(5), foto(6)];

describe('Galeria', () => {
  let fixture: ComponentFixture<Galeria>;
  const showModalOriginal = HTMLDialogElement.prototype.showModal;
  const closeOriginal = HTMLDialogElement.prototype.close;

  const anfitrion = () => fixture.nativeElement as HTMLElement;
  const todos = (selector: string) => Array.from(anfitrion().querySelectorAll(selector));
  const items = () => todos('.galeria__item');
  const boton = (texto: string) =>
    todos('button').find((b) => b.textContent?.trim() === texto) as HTMLButtonElement | undefined;
  const verMas = () => anfitrion().querySelector<HTMLButtonElement>('.galeria__mas');
  const anuncio = () => anfitrion().querySelector('.galeria__anuncio')?.textContent?.trim();

  const crear = async (elementos: readonly ElementoGaleria[], idioma: 'es' | 'ca' = 'es') => {
    datos.splice(0, datos.length, ...elementos);
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    await traductor.use(idioma);
    fixture = TestBed.createComponent(Galeria);
    await fixture.whenStable();
  };

  const pulsar = async (elemento: Element | undefined) => {
    (elemento as HTMLElement).click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    redes.splice(0, redes.length, { id: 'instagram', url: 'https://www.instagram.com/prueba/' });
    await TestBed.configureTestingModule({
      imports: [Galeria],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
  });

  afterEach(() => {
    HTMLDialogElement.prototype.showModal = showModalOriginal;
    HTMLDialogElement.prototype.close = closeOriginal;
    datos.splice(0, datos.length, ...DATOS_ORIGINALES);
    redes.splice(0, redes.length, ...REDES_ORIGINALES);
  });

  it('se crea', async () => {
    await crear(SEIS_FOTOS_Y_VIDEO);

    expect(fixture.componentInstance).toBeTruthy();
    expect(anfitrion().querySelectorAll('h2').length).toBe(1);
  });

  describe('contenido', () => {
    it('muestra 4 elementos al inicio y «Mostrando 4 de 7»', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      expect(items().length).toBe(4);
      expect(anuncio()).toBe('Mostrando 4 de 7');
      expect(verMas()).not.toBeNull();
    });

    it('con la colección vacía muestra el mensaje y ni «Ver más» ni anuncio', async () => {
      await crear([]);

      expect(items().length).toBe(0);
      expect(anfitrion().querySelector('.galeria__vacio')?.textContent?.trim()).toBe(
        'No hay contenido para este filtro.',
      );
      expect(verMas()).toBeNull();
      expect(anuncio()).toBe('');
    });

    it('con menos de 4 elementos los muestra todos sin «Ver más»', async () => {
      await crear([foto(1), video('video-a')]);

      expect(items().length).toBe(2);
      expect(verMas()).toBeNull();
      expect(anuncio()).toBe('Mostrando 2 de 2');
    });

    it('con exactamente 4 elementos no hay «Ver más»', async () => {
      await crear([foto(1), foto(2), foto(3), foto(4)]);

      expect(items().length).toBe(4);
      expect(verMas()).toBeNull();
    });

    it('«Ver más» suma 4, se oculta al llegar al final y no muta la colección', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      await pulsar(verMas()!);

      expect(items().length).toBe(7);
      expect(anuncio()).toBe('Mostrando 7 de 7');
      expect(verMas()).toBeNull();
      expect(datos.length).toBe(7);
    });

    it('con más de 8 elementos «Ver más» sigue disponible tras el primer paso', async () => {
      await crear([1, 2, 3, 4, 5, 6].flatMap((n) => [foto(n % 6 || 6), video(`video-${n}`)]));

      await pulsar(verMas()!);

      expect(items().length).toBe(8);
      expect(verMas()).not.toBeNull();
    });

    it('al desaparecer «Ver más» el foco pasa al control del primer elemento nuevo', async () => {
      await crear([foto(1), foto(2), foto(3), foto(4), video('video-b')]);

      await pulsar(verMas()!);

      const nuevo = items()[4];
      expect(document.activeElement).not.toBe(nuevo);
      expect(nuevo.contains(document.activeElement)).toBe(true);
    });

    it('al desaparecer «Ver más» el foco pasa al propio elemento si no tiene controles', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      await pulsar(verMas()!);

      expect(document.activeElement).toBe(items()[4]);
    });

    it('si «Ver más» sigue visible el foco no se mueve a la lista', async () => {
      await crear(Array.from({ length: 9 }, (_, i) => video(`video-${i}`)));

      await pulsar(verMas()!);

      expect(verMas()).not.toBeNull();
      expect(anfitrion().querySelector('.galeria__lista')!.contains(document.activeElement)).toBe(
        false,
      );
    });
  });

  describe('filtros', () => {
    it('Fotografías y Vídeos filtran y Todo vuelve a mostrar todo', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      await pulsar(boton('Fotografías'));

      expect(todos('app-imagen').length).toBe(4);
      expect(todos('app-youtube-player').length).toBe(0);
      expect(anuncio()).toBe('Mostrando 4 de 6');

      await pulsar(boton('Vídeos'));

      expect(todos('app-imagen').length).toBe(0);
      expect(todos('app-youtube-player').length).toBe(1);
      expect(anuncio()).toBe('Mostrando 1 de 1');

      await pulsar(boton('Todo'));

      expect(items().length).toBe(4);
    });

    it('cambiar de filtro reinicia la cantidad a 4', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);
      await pulsar(verMas()!);
      expect(items().length).toBe(7);

      await pulsar(boton('Fotografías'));

      expect(items().length).toBe(4);
      expect(verMas()).not.toBeNull();
    });

    it('un filtro sin resultados muestra el mensaje de vacío', async () => {
      await crear([foto(1), foto(2)]);

      await pulsar(boton('Vídeos'));

      expect(items().length).toBe(0);
      expect(anfitrion().querySelector('.galeria__vacio')).not.toBeNull();
    });

    it('los botones usan aria-pressed y el grupo tiene etiqueta', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      const grupo = anfitrion().querySelector('[role="group"]');
      expect(grupo?.getAttribute('aria-label')).toBe('Filtrar contenido');
      expect(boton('Todo')?.getAttribute('aria-pressed')).toBe('true');
      expect(boton('Vídeos')?.getAttribute('aria-pressed')).toBe('false');

      await pulsar(boton('Vídeos'));

      expect(boton('Todo')?.getAttribute('aria-pressed')).toBe('false');
      expect(boton('Vídeos')?.getAttribute('aria-pressed')).toBe('true');
    });
  });

  describe('multimedia', () => {
    it('pinta app-imagen, app-youtube-player y app-visor-imagen', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      expect(todos('app-imagen').length).toBe(3);
      expect(todos('app-youtube-player').length).toBe(1);
      expect(todos('app-visor-imagen').length).toBe(1);
    });

    it('las fotos sin ruta son placeholder y no se pueden ampliar', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      expect(todos('app-imagen app-placeholder').length).toBe(3);
      expect(todos('.imagen__ampliar').length).toBe(0);
    });

    describe('índice del visor con contenido intercalado', () => {
      // Las fotos con ruta ocupan los puestos 3, 4 y 5 de la colección: un índice calculado sobre
      // toda la colección se saldría del rango del visor (3 imágenes) y abriría la foto equivocada.
      const intercalados = [
        foto(1),
        video('video-a'),
        foto(2),
        foto(3, 'images/galeria/a.webp'),
        foto(4, 'images/galeria/b.webp'),
        foto(5, 'images/galeria/c.webp'),
      ];

      for (const [posicion, ruta] of [
        [0, 'images/galeria/a.webp'],
        [1, 'images/galeria/b.webp'],
        [2, 'images/galeria/c.webp'],
      ] as const) {
        it(`ampliar la foto ${posicion + 1} con ruta abre esa foto`, async () => {
          await crear(intercalados);
          await pulsar(verMas()!);
          todos('app-imagen img').forEach((img) => img.dispatchEvent(new Event('load')));
          await fixture.whenStable();

          const ampliar = todos('.imagen__ampliar');
          expect(ampliar.length).toBe(3);

          await pulsar(ampliar[posicion]);

          expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1);
          const visor = anfitrion().querySelector('app-visor-imagen')!;
          expect(visor.querySelector('img')?.getAttribute('src')).toBe(ruta);
          expect(visor.querySelector('.visor-imagen__contador')?.textContent?.trim()).toBe(
            `${posicion + 1} / 3`,
          );
        });
      }
    });

    it('el visor solo cuenta las fotos con ruta visibles: ni vídeos ni placeholders', async () => {
      await crear([
        video('video-a'),
        foto(1),
        foto(2, 'images/galeria/a.webp'),
        foto(3, 'images/galeria/b.webp'),
      ]);
      todos('app-imagen img').forEach((img) => img.dispatchEvent(new Event('load')));
      await fixture.whenStable();

      await pulsar(todos('.imagen__ampliar')[0]);

      const visor = anfitrion().querySelector('app-visor-imagen')!;
      expect(visor.querySelector('img')?.getAttribute('src')).toBe('images/galeria/a.webp');
      expect(visor.querySelector('.visor-imagen__contador')?.textContent?.trim()).toBe('1 / 2');
    });
  });

  describe('textos', () => {
    it('muestra los textos en castellano', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO, 'es');

      expect(anfitrion().querySelector('h2')?.textContent?.trim()).toBe('En directo');
      expect(verMas()?.textContent?.trim()).toBe('Ver más');
      expect(boton('Fotografías')).toBeDefined();
      expect(anfitrion().querySelector('.galeria__redes-titulo')?.textContent?.trim()).toBe(
        '¿Quieres ver más?',
      );
    });

    it('muestra los textos en valenciano', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO, 'ca');

      expect(anfitrion().querySelector('h2')?.textContent?.trim()).toBe('En directe');
      expect(verMas()?.textContent?.trim()).toBe('Veure més');
      expect(boton('Fotografies')).toBeDefined();
      expect(anuncio()).toBe('Mostrant 4 de 7');
      expect(anfitrion().querySelector('.galeria__redes-titulo')?.textContent?.trim()).toBe(
        "Vols vore'n més?",
      );
    });
  });

  describe('Instagram', () => {
    it('pinta el enlace con la URL del config, pestaña nueva y rel seguro', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);
      const enlace = anfitrion().querySelector<HTMLAnchorElement>('.galeria__redes a')!;

      expect(enlace.getAttribute('href')).toBe('https://www.instagram.com/prueba/');
      expect(enlace.getAttribute('target')).toBe('_blank');
      expect(enlace.getAttribute('rel')).toBe('noopener noreferrer');
      expect(enlace.getAttribute('aria-label')).toContain('Se abre en una pestaña nueva');
      expect(enlace.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('sin ninguna URL no hay bloque de redes', async () => {
      redes.splice(0, redes.length, { id: 'instagram', url: '' }, { id: 'tiktok', url: '' });
      await crear(SEIS_FOTOS_Y_VIDEO);

      expect(anfitrion().querySelector('.galeria__redes')).toBeNull();
    });
  });

  describe('TikTok', () => {
    it('pinta un segundo enlace con la URL del config, pestaña nueva y rel seguro', async () => {
      redes.push({ id: 'tiktok', url: 'https://www.tiktok.com/@prueba' });
      await crear(SEIS_FOTOS_Y_VIDEO);
      const enlaces = anfitrion().querySelectorAll<HTMLAnchorElement>('.galeria__redes a');

      expect(enlaces.length).toBe(2);
      expect(enlaces[1].getAttribute('href')).toBe('https://www.tiktok.com/@prueba');
      expect(enlaces[1].getAttribute('target')).toBe('_blank');
      expect(enlaces[1].getAttribute('rel')).toBe('noopener noreferrer');
      expect(enlaces[1].getAttribute('aria-label')).toContain('Se abre en una pestaña nueva');
    });

    it('sin URL de TikTok solo queda el botón de Instagram', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      expect(anfitrion().querySelectorAll('.galeria__redes a').length).toBe(1);
    });

    it('con solo TikTok el bloque se muestra con un único botón', async () => {
      redes.splice(0, redes.length, { id: 'tiktok', url: 'https://www.tiktok.com/@prueba' });
      await crear(SEIS_FOTOS_Y_VIDEO);

      expect(anfitrion().querySelectorAll('.galeria__redes a').length).toBe(1);
    });
  });

  describe('accesibilidad', () => {
    it('el anuncio es una región aria-live polite y la sección está etiquetada', async () => {
      await crear(SEIS_FOTOS_Y_VIDEO);

      expect(anfitrion().querySelector('.galeria__anuncio')?.getAttribute('aria-live')).toBe(
        'polite',
      );
      const seccion = anfitrion().querySelector('section')!;
      expect(seccion.getAttribute('aria-labelledby')).toBe('galeria-titulo');
      expect(anfitrion().querySelector('#galeria-titulo')).not.toBeNull();
      expect(seccion.classList.contains('l-section--alt')).toBe(false);
    });
  });
});
