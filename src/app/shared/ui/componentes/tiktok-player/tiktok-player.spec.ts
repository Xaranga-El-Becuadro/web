import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { TiktokPlayer } from './tiktok-player';

const ID = '7713383469057035523';
const OTRO_ID = '6718335390845095173';

describe('TiktokPlayer', () => {
  let fixture: ComponentFixture<TiktokPlayer>;

  const anfitrion = () => fixture.nativeElement as HTMLElement;
  const iframe = () => anfitrion().querySelector('iframe');
  const boton = () => anfitrion().querySelector<HTMLButtonElement>('button');
  const enlace = () => anfitrion().querySelector('a');
  const miniatura = () => anfitrion().querySelector('img');
  const placeholder = () => anfitrion().querySelector('app-placeholder');

  const poner = async (entradas: Record<string, unknown>) => {
    for (const [nombre, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nombre, valor);
    }
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TiktokPlayer],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] }),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(TiktokPlayer);
    fixture.componentRef.setInput('titulo', 'Pasacalles');
    await fixture.whenStable();
  });

  describe('sin vídeo válido', () => {
    it('sin id muestra el placeholder con el título, sin iframe, botón ni enlace', () => {
      expect(placeholder()?.textContent).toContain('Pasacalles');
      expect(iframe()).toBeNull();
      expect(boton()).toBeNull();
      expect(enlace()).toBeNull();
    });

    it.each([
      ['vacío', ''],
      ['corto', '123'],
      ['letras', '77133830694570355xx'],
      ['URL completa', `https://www.tiktok.com/@a/video/${ID}`],
      ['con barra', '7713383469057/35523'],
      ['con etiqueta', '<script>a</script>'],
    ])('un id %s produce placeholder y nunca llega al iframe', async (_caso, id) => {
      await poner({ videoId: id });

      expect(placeholder()).not.toBeNull();
      expect(boton()).toBeNull();
      expect(iframe()).toBeNull();
      expect(enlace()).toBeNull();
    });
  });

  describe('con un id válido', () => {
    beforeEach(() => poner({ videoId: ID }));

    it('muestra botón y enlace, sin iframe ni conexión con TikTok antes del clic', () => {
      expect(placeholder()).toBeNull();
      expect(iframe()).toBeNull();
      expect(boton()?.getAttribute('aria-label')).toContain('Pasacalles');
      expect(enlace()?.getAttribute('href')).toBe(`https://www.tiktok.com/@/video/${ID}`);
      expect(enlace()?.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('al pulsar crea el iframe del reproductor de TikTok con autoplay y quita el botón', async () => {
      boton()?.click();
      await fixture.whenStable();

      expect(iframe()?.getAttribute('src')).toBe(
        `https://www.tiktok.com/player/v1/${ID}?rel=0&autoplay=1`,
      );
      expect(iframe()?.getAttribute('title')).toBe('Pasacalles');
      expect(boton()).toBeNull();
    });

    it('sin autoplay la URL no lo lleva', async () => {
      await poner({ autoplay: false });
      boton()?.click();
      await fixture.whenStable();

      expect(iframe()?.getAttribute('src')).toBe(`https://www.tiktok.com/player/v1/${ID}?rel=0`);
    });

    it('al cambiar el id se destruye el iframe y vuelve el botón', async () => {
      boton()?.click();
      await fixture.whenStable();
      await poner({ videoId: OTRO_ID });

      expect(iframe()).toBeNull();
      expect(boton()).not.toBeNull();
    });
  });

  describe('portada de TikTok', () => {
    const PORTADA = 'https://p16-sign-va.tiktokcdn.com/portada.jpeg?x=1';
    const OEMBED = (r: { url: string }) => r.url.startsWith('https://www.tiktok.com/oembed');
    const peticion = () => TestBed.inject(HttpTestingController).expectOne(OEMBED);

    it('pide el oEmbed del vídeo y pinta su thumbnail_url', async () => {
      await poner({ videoId: ID });
      const req = peticion();
      expect(decodeURIComponent(req.request.url)).toContain(`https://www.tiktok.com/@/video/${ID}`);
      req.flush({ thumbnail_url: PORTADA });
      await fixture.whenStable();

      expect(miniatura()?.getAttribute('src')).toBe(PORTADA);
      expect(miniatura()?.getAttribute('alt')).toBe('');
    });

    it('rechaza una portada que no sea https de TikTok', async () => {
      await poner({ videoId: ID });
      peticion().flush({ thumbnail_url: 'https://ejemplo.com/portada.jpg' });
      await fixture.whenStable();

      expect(miniatura()).toBeNull();
      expect(boton()).not.toBeNull();
    });

    it('si la petición falla se queda sin portada pero con botón', async () => {
      await poner({ videoId: ID });
      peticion().error(new ProgressEvent('error'));
      await fixture.whenStable();

      expect(miniatura()).toBeNull();
      expect(boton()).not.toBeNull();
    });

    it('si la imagen no carga se oculta', async () => {
      await poner({ videoId: ID });
      peticion().flush({ thumbnail_url: PORTADA });
      await fixture.whenStable();
      miniatura()?.dispatchEvent(new Event('error'));
      await fixture.whenStable();

      expect(miniatura()).toBeNull();
    });

    it('la miniatura indicada por input tiene prioridad', async () => {
      await poner({ videoId: ID, miniatura: '/images/galeria/miniaturas/a.webp' });
      peticion().flush({ thumbnail_url: PORTADA });
      await fixture.whenStable();

      expect(miniatura()?.getAttribute('src')).toBe('/images/galeria/miniaturas/a.webp');
    });

    it('sin id válido no se hace ninguna petición', async () => {
      await poner({ videoId: 'abc' });

      TestBed.inject(HttpTestingController).expectNone(OEMBED);
    });
  });
});
