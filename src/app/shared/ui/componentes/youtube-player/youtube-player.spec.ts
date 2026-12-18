import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { YoutubePlayer } from './youtube-player';

const ID = 'dQw4w9WgXcQ';
const OTRO_ID = 'abcdefghijk';

describe('YoutubePlayer', () => {
  let fixture: ComponentFixture<YoutubePlayer>;

  const anfitrion = () => fixture.nativeElement as HTMLElement;
  const iframe = () => anfitrion().querySelector('iframe');
  const boton = () => anfitrion().querySelector<HTMLButtonElement>('button');
  const enlace = () => anfitrion().querySelector('a');
  const placeholder = () => anfitrion().querySelector('app-placeholder');
  const miniatura = () => anfitrion().querySelector('img');

  const poner = async (entradas: Record<string, unknown>) => {
    for (const [nombre, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nombre, valor);
    }
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [YoutubePlayer],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(YoutubePlayer);
    fixture.componentRef.setInput('titulo', 'Pasacalles');
    await fixture.whenStable();
  });

  describe('sin vídeo válido', () => {
    it('sin id muestra el placeholder de vídeo con el título, sin iframe, botón ni enlace', () => {
      expect(placeholder()).not.toBeNull();
      expect(placeholder()?.textContent).toContain('Pasacalles');
      expect(iframe()).toBeNull();
      expect(boton()).toBeNull();
      expect(enlace()).toBeNull();
    });

    it.each([
      ['vacío', ''],
      ['corto', 'abc'],
      ['largo', 'dQw4w9WgXcQx'],
      ['URL completa', `https://www.youtube.com/watch?v=${ID}`],
      ['con barra', 'dQw4w9/gXcQ'],
      ['con etiqueta', '<script>a</script>'],
    ])('un id %s produce placeholder y nunca llega al iframe', async (_caso, id) => {
      await poner({ videoId: id });

      expect(placeholder()).not.toBeNull();
      expect(boton()).toBeNull();
      expect(iframe()).toBeNull();
      expect(enlace()).toBeNull();
    });
  });

  describe('facade', () => {
    beforeEach(async () => {
      await poner({ videoId: ID, miniatura: 'images/galeria/miniaturas/a.jpg' });
    });

    it('muestra miniatura y botón, y no hay iframe antes del clic', () => {
      expect(placeholder()).toBeNull();
      expect(iframe()).toBeNull();
      expect(miniatura()?.getAttribute('src')).toBe('images/galeria/miniaturas/a.jpg');
      expect(miniatura()?.getAttribute('loading')).toBe('lazy');
      expect(miniatura()?.getAttribute('fetchpriority')).toBeNull();
      expect(boton()).not.toBeNull();
    });

    it('con prioritaria la miniatura se carga ya y con prioridad alta', async () => {
      await poner({ prioritaria: true });

      expect(miniatura()?.getAttribute('loading')).toBe('eager');
      expect(miniatura()?.getAttribute('fetchpriority')).toBe('high');
    });

    it('el botón tiene un nombre accesible con el título del vídeo', () => {
      expect(boton()?.getAttribute('type')).toBe('button');
      expect(boton()?.getAttribute('aria-label')).toBe('multimedia.reproducir: Pasacalles');
    });

    it('no crea ningún iframe ni enlace externo en <head> antes del clic', () => {
      expect(document.querySelector('iframe')).toBeNull();
      expect(document.head.querySelector('link[rel="preconnect"], link[rel="dns-prefetch"]')).toBe(
        null,
      );
    });

    it('sin miniatura indicada usa la del propio vídeo de YouTube', async () => {
      await poner({ miniatura: null });

      expect(miniatura()?.getAttribute('src')).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
      expect(boton()).not.toBeNull();
    });

    it('una miniatura que falla mantiene el botón y no cambia a placeholder', async () => {
      miniatura()?.dispatchEvent(new Event('error'));
      await fixture.whenStable();

      expect(miniatura()).toBeNull();
      expect(placeholder()).toBeNull();
      expect(boton()).not.toBeNull();
    });

    it('muestra el enlace «Ver en YouTube» en una pestaña nueva y de forma segura', () => {
      expect(enlace()?.getAttribute('href')).toBe(`https://www.youtube.com/watch?v=${ID}`);
      expect(enlace()?.getAttribute('target')).toBe('_blank');
      expect(enlace()?.getAttribute('rel')).toBe('noopener noreferrer');
    });
  });

  describe('activado', () => {
    beforeEach(async () => {
      await poner({ videoId: ID });
      boton()?.click();
      await fixture.whenStable();
    });

    it('crea el iframe con la URL de youtube-nocookie y autoplay', () => {
      expect(iframe()?.getAttribute('src')).toBe(
        `https://www.youtube-nocookie.com/embed/${ID}?rel=0&playsinline=1&autoplay=1`,
      );
      expect(boton()).toBeNull();
    });

    it('lleva título, permisos, pantalla completa y política de referrer', () => {
      expect(iframe()?.getAttribute('title')).toBe('Pasacalles');
      expect(iframe()?.getAttribute('allow')).toBe(
        'autoplay; encrypted-media; picture-in-picture; fullscreen',
      );
      expect(iframe()?.hasAttribute('allowfullscreen')).toBe(true);
      expect(iframe()?.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
      expect(iframe()?.hasAttribute('sandbox')).toBe(false);
    });

    it('pasa el foco al iframe', () => {
      expect(document.activeElement).toBe(iframe());
    });

    it('mantiene el enlace «Ver en YouTube» con el iframe activo', () => {
      expect(enlace()).not.toBeNull();
    });

    it('al cambiar el id destruye el iframe y vuelve a la facade del nuevo vídeo', async () => {
      await poner({ videoId: OTRO_ID });

      expect(iframe()).toBeNull();
      expect(boton()).not.toBeNull();
      expect(enlace()?.getAttribute('href')).toBe(`https://www.youtube.com/watch?v=${OTRO_ID}`);
    });

    it('si el id pasa a ser inválido vuelve al placeholder', async () => {
      await poner({ videoId: null });

      expect(iframe()).toBeNull();
      expect(placeholder()).not.toBeNull();
    });
  });

  it('sin autoplay la URL no lo incluye', async () => {
    await poner({ videoId: ID, autoplay: false });
    boton()?.click();
    await fixture.whenStable();

    expect(iframe()?.getAttribute('src')).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?rel=0&playsinline=1`,
    );
  });

  it('aplica la proporción indicada', async () => {
    await poner({ videoId: ID, proporcion: '9/16' });

    expect(anfitrion().style.getPropertyValue('--proporcion')).toBe('9/16');
  });

  it('sin id válido no pide ninguna miniatura remota', async () => {
    await poner({ videoId: null });

    expect(anfitrion().innerHTML).not.toContain('ytimg.com');
  });
});
