import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import es from '../../../../../public/i18n/es.json';
import ca from '../../../../../public/i18n/ca.json';
import { Cabecera } from './cabecera';

class ObservadorFalso {
  static instancias: ObservadorFalso[] = [];
  readonly observados: Element[] = [];
  readonly disconnect = vi.fn();

  constructor(private readonly callback: IntersectionObserverCallback) {
    ObservadorFalso.instancias.push(this);
  }

  observe(elemento: Element): void {
    this.observados.push(elemento);
  }

  emitir(visibles: Record<string, number>): void {
    const entradas = this.observados.map((objetivo) => {
      const ratio = visibles[objetivo.id] ?? 0;
      return { target: objetivo, isIntersecting: ratio > 0, intersectionRatio: ratio };
    });
    this.callback(entradas as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  }
}

describe('Cabecera', () => {
  const idsSecciones = ['inicio', 'nosotros', 'servicios', 'galeria', 'patrocinadores', 'contacto'];
  let fixture: ComponentFixture<Cabecera>;
  let elemento: HTMLElement;
  let secciones: HTMLElement[];
  let alCambiarAncho: ((evento: { matches: boolean }) => void) | undefined;
  const quitarEscuchaAncho = vi.fn();

  const boton = (): HTMLButtonElement =>
    elemento.querySelector<HTMLButtonElement>('.cabecera__menu-boton')!;
  const panel = (): HTMLElement => elemento.querySelector<HTMLElement>('.cabecera__panel')!;
  const enlacesNav = (): HTMLAnchorElement[] =>
    Array.from(elemento.querySelectorAll<HTMLAnchorElement>('nav a'));
  const observador = (): ObservadorFalso => ObservadorFalso.instancias[0];

  async function crear(): Promise<void> {
    fixture = TestBed.createComponent(Cabecera);
    elemento = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  async function abrirMenu(): Promise<void> {
    boton().click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    ObservadorFalso.instancias = [];
    alCambiarAncho = undefined;
    quitarEscuchaAncho.mockClear();
    vi.stubGlobal('IntersectionObserver', ObservadorFalso);
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: (_: string, escucha: (evento: { matches: boolean }) => void) =>
          (alCambiarAncho = escucha),
        removeEventListener: quitarEscuchaAncho,
      })),
    );
    secciones = idsSecciones.map((id) => {
      const seccion = document.createElement('section');
      seccion.id = id;
      document.body.appendChild(seccion);
      return seccion;
    });
    await TestBed.configureTestingModule({
      imports: [Cabecera],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
  });

  afterEach(() => {
    secciones.forEach((seccion) => seccion.remove());
    window.location.hash = '';
    vi.unstubAllGlobals();
  });

  it('se crea', async () => {
    await crear();

    expect(fixture.componentInstance).toBeTruthy();
  });

  it('enlaza con nosotros, servicios y galería mediante anclas', async () => {
    await crear();

    expect(enlacesNav().map((enlace) => enlace.getAttribute('href'))).toEqual([
      '#nosotros',
      '#servicios',
      '#galeria',
    ]);
  });

  it('enlaza el logo con #inicio y el botón con #contacto', async () => {
    await crear();

    expect(elemento.querySelector('.cabecera__marca')?.getAttribute('href')).toBe('#inicio');
    expect(elemento.querySelector('.cabecera__contratar')?.getAttribute('href')).toBe('#contacto');
  });

  it('incluye el selector de idioma', async () => {
    await crear();

    expect(elemento.querySelector('app-selector-idioma')).not.toBeNull();
  });

  it('abre y cierra el menú con el botón y actualiza aria-expanded y la etiqueta', async () => {
    await crear();
    expect(boton().getAttribute('aria-expanded')).toBe('false');
    expect(boton().getAttribute('aria-label')).toBe('Abrir menú');

    await abrirMenu();
    expect(boton().getAttribute('aria-expanded')).toBe('true');
    expect(boton().getAttribute('aria-label')).toBe('Cerrar menú');
    expect(elemento.querySelector('header')?.classList).toContain('cabecera--abierta');

    boton().click();
    await fixture.whenStable();
    expect(boton().getAttribute('aria-expanded')).toBe('false');
  });

  it('enlaza el botón con el panel mediante aria-controls', async () => {
    await crear();

    expect(boton().getAttribute('aria-controls')).toBe(panel().id);
    expect(panel().id).not.toBe('');
  });

  it('cierra con Escape y devuelve el foco al botón', async () => {
    await crear();
    await abrirMenu();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(boton().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(boton());
  });

  it('cierra al elegir una opción', async () => {
    await crear();
    await abrirMenu();

    enlacesNav()[0].click();
    await fixture.whenStable();

    expect(boton().getAttribute('aria-expanded')).toBe('false');
  });

  it('cierra al pulsar fuera de la cabecera y no al pulsar dentro', async () => {
    await crear();
    await abrirMenu();

    panel().click();
    await fixture.whenStable();
    expect(boton().getAttribute('aria-expanded')).toBe('true');

    document.body.click();
    await fixture.whenStable();
    expect(boton().getAttribute('aria-expanded')).toBe('false');
  });

  it('cierra al pasar a escritorio', async () => {
    await crear();
    await abrirMenu();

    alCambiarAncho?.({ matches: true });
    await fixture.whenStable();

    expect(boton().getAttribute('aria-expanded')).toBe('false');
  });

  it('marca la sección visible con aria-current', async () => {
    await crear();

    observador().emitir({ servicios: 0.6, nosotros: 0.2 });
    await fixture.whenStable();

    const activos = enlacesNav().filter((enlace) => enlace.getAttribute('aria-current'));
    expect(activos.length).toBe(1);
    expect(activos[0].getAttribute('href')).toBe('#servicios');
    expect(activos[0].getAttribute('aria-current')).toBe('location');
  });

  it('no marca ningún enlace si gana una sección sin enlace', async () => {
    await crear();
    observador().emitir({ servicios: 0.6 });
    await fixture.whenStable();

    observador().emitir({ servicios: 0, patrocinadores: 0.8 });
    await fixture.whenStable();

    expect(enlacesNav().some((enlace) => enlace.hasAttribute('aria-current'))).toBe(false);
  });

  it('observa las seis secciones', async () => {
    await crear();

    expect(observador().observados.map((seccion) => seccion.id)).toEqual(idsSecciones);
  });

  it('inicializa la sección activa con el hash', async () => {
    window.location.hash = '#galeria';
    await crear();

    const activo = enlacesNav().find((enlace) => enlace.hasAttribute('aria-current'));
    expect(activo?.getAttribute('href')).toBe('#galeria');
  });

  it('actualiza la sección activa con hashchange', async () => {
    await crear();

    window.location.hash = '#nosotros';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await fixture.whenStable();

    const activo = enlacesNav().find((enlace) => enlace.hasAttribute('aria-current'));
    expect(activo?.getAttribute('href')).toBe('#nosotros');
  });

  it('traduce etiquetas y botón al valenciano', async () => {
    await crear();
    TestBed.inject(TranslateService).use('ca');
    await fixture.whenStable();

    expect(boton().getAttribute('aria-label')).toBe('Obrir menú');
    expect(elemento.querySelector('.cabecera__contratar')?.textContent?.trim()).toBe(
      "Contracta'ns",
    );
    expect(elemento.querySelector('nav')?.getAttribute('aria-label')).toBe('Navegació principal');
  });

  it('desconecta el observador y retira los listeners al destruir', async () => {
    await crear();

    fixture.destroy();

    expect(observador().disconnect).toHaveBeenCalled();
    expect(quitarEscuchaAncho).toHaveBeenCalled();
  });
});
