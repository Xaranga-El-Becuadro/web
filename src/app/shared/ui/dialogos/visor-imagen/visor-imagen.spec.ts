import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { ImagenVisor } from '../../multimedia.model';
import { VisorImagen } from './visor-imagen';

const IMAGENES: readonly ImagenVisor[] = [
  { origen: 'images/galeria/a.jpg', alt: 'Foto A' },
  { origen: 'images/galeria/b.jpg', alt: 'Foto B' },
  { origen: 'images/galeria/c.jpg', alt: 'Foto C' },
];

describe('VisorImagen', () => {
  let fixture: ComponentFixture<VisorImagen>;
  const showModalOriginal = HTMLDialogElement.prototype.showModal;
  const closeOriginal = HTMLDialogElement.prototype.close;

  const anfitrion = () => fixture.nativeElement as HTMLElement;
  const dialogo = () => anfitrion().querySelector('dialog') as HTMLDialogElement;
  const imagen = () => anfitrion().querySelector('img');
  const boton = (modificador: string) =>
    anfitrion().querySelector<HTMLButtonElement>(`.visor-imagen__control--${modificador}`);
  const contador = () => anfitrion().querySelector('.visor-imagen__contador');

  const poner = async (entradas: Record<string, unknown>) => {
    for (const [nombre, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nombre, valor);
    }
    await fixture.whenStable();
  };

  const abrir = async (indice?: number, disparador?: HTMLElement) => {
    fixture.componentInstance.abrir(indice, disparador);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    document.documentElement.style.overflow = '';

    await TestBed.configureTestingModule({
      imports: [VisorImagen],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(VisorImagen);
    await fixture.whenStable();
  });

  afterEach(() => {
    HTMLDialogElement.prototype.showModal = showModalOriginal;
    HTMLDialogElement.prototype.close = closeOriginal;
    document.documentElement.style.overflow = '';
  });

  it('con la colección vacía no abre', async () => {
    await abrir();

    expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('abre con showModal y muestra la imagen del índice inicial', async () => {
    await poner({ imagenes: IMAGENES, indice: 1 });
    await abrir();

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1);
    expect(imagen()?.getAttribute('src')).toBe('images/galeria/b.jpg');
    expect(imagen()?.getAttribute('alt')).toBe('Foto B');
  });

  it('abrir(indice) manda sobre el índice inicial y se normaliza al rango', async () => {
    await poner({ imagenes: IMAGENES });
    await abrir(2);

    expect(imagen()?.getAttribute('alt')).toBe('Foto C');

    fixture.componentInstance.cerrar();
    await abrir(99);

    expect(imagen()?.getAttribute('alt')).toBe('Foto C');

    fixture.componentInstance.cerrar();
    await abrir(-4);

    expect(imagen()?.getAttribute('alt')).toBe('Foto A');
  });

  it('el botón cerrar cierra y emite cerrado', async () => {
    let emitido = 0;
    fixture.componentInstance.cerrado.subscribe(() => emitido++);
    await poner({ imagenes: IMAGENES });
    await abrir();

    expect(boton('cerrar')?.getAttribute('aria-label')).toBe('multimedia.cerrar');

    boton('cerrar')?.click();

    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled();
    expect(emitido).toBe(1);
  });

  it('Escape (cancel) cierra el visor sin dejar que el navegador lo haga', async () => {
    let emitido = 0;
    fixture.componentInstance.cerrado.subscribe(() => emitido++);
    await poner({ imagenes: IMAGENES });
    await abrir();

    const cancelar = new Event('cancel', { cancelable: true });
    dialogo().dispatchEvent(cancelar);

    expect(cancelar.defaultPrevented).toBe(true);
    expect(emitido).toBe(1);
  });

  it('un clic en el fondo cierra y un clic en la imagen no', async () => {
    let emitido = 0;
    fixture.componentInstance.cerrado.subscribe(() => emitido++);
    await poner({ imagenes: IMAGENES });
    await abrir();

    imagen()?.click();

    expect(emitido).toBe(0);

    dialogo().click();

    expect(emitido).toBe(1);
  });

  it('el evento close nativo tras cerrar no emite dos veces', async () => {
    let emitido = 0;
    fixture.componentInstance.cerrado.subscribe(() => emitido++);
    await poner({ imagenes: IMAGENES });
    await abrir();

    boton('cerrar')?.click();
    dialogo().dispatchEvent(new Event('close'));

    expect(emitido).toBe(1);
  });

  it('navega de forma circular con los botones y actualiza el contador', async () => {
    await poner({ imagenes: IMAGENES });
    await abrir();

    expect(contador()?.textContent?.trim()).toBe('1 / 3');
    expect(boton('anterior')?.getAttribute('aria-label')).toBe('multimedia.anterior');
    expect(boton('siguiente')?.getAttribute('aria-label')).toBe('multimedia.siguiente');

    boton('anterior')?.click();
    await fixture.whenStable();

    expect(imagen()?.getAttribute('alt')).toBe('Foto C');
    expect(contador()?.textContent?.trim()).toBe('3 / 3');

    boton('siguiente')?.click();
    await fixture.whenStable();

    expect(imagen()?.getAttribute('alt')).toBe('Foto A');
  });

  it('el contador se anuncia con aria-live polite', async () => {
    await poner({ imagenes: IMAGENES });
    await abrir();

    expect(contador()?.getAttribute('aria-live')).toBe('polite');
  });

  it('navega con las flechas del teclado mientras está abierto', async () => {
    await poner({ imagenes: IMAGENES });
    await abrir();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();

    expect(imagen()?.getAttribute('alt')).toBe('Foto B');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();

    expect(imagen()?.getAttribute('alt')).toBe('Foto C');
  });

  it('con una sola imagen no hay botones de navegación ni contador, y las flechas no hacen nada', async () => {
    await poner({ imagenes: [IMAGENES[0]] });
    await abrir();

    expect(boton('anterior')).toBeNull();
    expect(boton('siguiente')).toBeNull();
    expect(contador()).toBeNull();
    expect(boton('cerrar')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();

    expect(imagen()?.getAttribute('alt')).toBe('Foto A');
  });

  it('bloquea el scroll de <html> al abrir y restaura el valor previo al cerrar', async () => {
    document.documentElement.style.overflow = 'scroll';
    await poner({ imagenes: IMAGENES });
    await abrir();

    expect(document.documentElement.style.overflow).toBe('hidden');

    fixture.componentInstance.cerrar();

    expect(document.documentElement.style.overflow).toBe('scroll');
  });

  it('restaura el scroll si se destruye abierto', async () => {
    await poner({ imagenes: IMAGENES });
    await abrir();

    expect(document.documentElement.style.overflow).toBe('hidden');

    fixture.destroy();

    expect(document.documentElement.style.overflow).toBe('');
  });

  it('registra el listener de teclado solo mientras está abierto', async () => {
    const anadir = vi.spyOn(document, 'addEventListener');
    const quitar = vi.spyOn(document, 'removeEventListener');
    await poner({ imagenes: IMAGENES });

    expect(anadir.mock.calls.filter(([tipo]) => tipo === 'keydown')).toHaveLength(0);

    await abrir();
    const [, manejador] = anadir.mock.calls.find(([tipo]) => tipo === 'keydown') ?? [];

    expect(manejador).toBeDefined();

    fixture.componentInstance.cerrar();

    expect(quitar).toHaveBeenCalledWith('keydown', manejador);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();
    anadir.mockRestore();
    quitar.mockRestore();
  });

  it('retira el listener al destruirse abierto', async () => {
    const quitar = vi.spyOn(document, 'removeEventListener');
    await poner({ imagenes: IMAGENES });
    await abrir();

    fixture.destroy();

    expect(quitar.mock.calls.some(([tipo]) => tipo === 'keydown')).toBe(true);
    quitar.mockRestore();
  });

  it('devuelve el foco al disparador al cerrar', async () => {
    const disparador = document.createElement('button');
    document.body.appendChild(disparador);
    await poner({ imagenes: IMAGENES });
    await abrir(0, disparador);

    fixture.componentInstance.cerrar();

    expect(document.activeElement).toBe(disparador);
    disparador.remove();
  });

  it('sin disparador explícito devuelve el foco al elemento activo al abrir', async () => {
    const disparador = document.createElement('button');
    document.body.appendChild(disparador);
    disparador.focus();
    await poner({ imagenes: IMAGENES });
    await abrir();
    (document.activeElement as HTMLElement | null)?.blur();

    fixture.componentInstance.cerrar();

    expect(document.activeElement).toBe(disparador);
    disparador.remove();
  });

  it('no abre dos veces seguidas', async () => {
    await poner({ imagenes: IMAGENES });
    await abrir();
    await abrir(2);

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1);
    expect(imagen()?.getAttribute('alt')).toBe('Foto A');
  });

  describe('deslizamiento', () => {
    const deslizar = async (dx: number, dy = 0) => {
      const base = { pointerId: 1, isPrimary: true, bubbles: true };
      dialogo().dispatchEvent(
        new PointerEvent('pointerdown', { ...base, clientX: 200, clientY: 200 }),
      );
      dialogo().dispatchEvent(
        new PointerEvent('pointerup', { ...base, clientX: 200 + dx, clientY: 200 + dy }),
      );
      await fixture.whenStable();
    };

    it('deslizar a la izquierda pasa a la siguiente y a la derecha a la anterior, de forma circular', async () => {
      await poner({ imagenes: IMAGENES });
      await abrir();

      await deslizar(-80);

      expect(imagen()?.getAttribute('alt')).toBe('Foto B');

      await deslizar(80);
      await deslizar(80);

      expect(imagen()?.getAttribute('alt')).toBe('Foto C');
    });

    it('el umbral es de 50 px: 50 cambia de imagen y 49 no', async () => {
      await poner({ imagenes: IMAGENES });
      await abrir();

      await deslizar(-49);

      expect(imagen()?.getAttribute('alt')).toBe('Foto A');

      await deslizar(-50);

      expect(imagen()?.getAttribute('alt')).toBe('Foto B');
    });

    it('un deslizamiento vertical o diagonal con |dx| ≤ |dy| no cambia de imagen', async () => {
      await poner({ imagenes: IMAGENES });
      await abrir();

      await deslizar(-120, 150);
      await deslizar(-100, 100);

      expect(imagen()?.getAttribute('alt')).toBe('Foto A');
    });

    it('con una sola imagen no actúa ni se traga el clic siguiente en el fondo', async () => {
      let emitido = 0;
      fixture.componentInstance.cerrado.subscribe(() => emitido++);
      await poner({ imagenes: [IMAGENES[0]] });
      await abrir();

      await deslizar(-100);
      dialogo().click();

      expect(imagen()?.getAttribute('alt')).toBe('Foto A');
      expect(emitido).toBe(1);
    });

    it('un toque de un puntero no primario no inicia un deslizamiento', async () => {
      await poner({ imagenes: IMAGENES });
      await abrir();

      dialogo().dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 2,
          isPrimary: false,
          clientX: 200,
          clientY: 200,
        }),
      );
      dialogo().dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 2, isPrimary: false, clientX: 0, clientY: 200 }),
      );
      await fixture.whenStable();

      expect(imagen()?.getAttribute('alt')).toBe('Foto A');
    });

    it('no cierra el visor y el clic posterior en el fondo no se interpreta como cierre', async () => {
      let emitido = 0;
      fixture.componentInstance.cerrado.subscribe(() => emitido++);
      await poner({ imagenes: IMAGENES });
      await abrir();

      await deslizar(-80);
      dialogo().click();

      expect(emitido).toBe(0);

      dialogo().click();

      expect(emitido).toBe(1);
    });

    it('un toque cancelado no deja un deslizamiento pendiente', async () => {
      await poner({ imagenes: IMAGENES });
      await abrir();

      dialogo().dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 1,
          isPrimary: true,
          clientX: 200,
          clientY: 200,
        }),
      );
      dialogo().dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 }));
      dialogo().dispatchEvent(
        new PointerEvent('pointerup', { pointerId: 1, isPrimary: true, clientX: 0, clientY: 200 }),
      );
      await fixture.whenStable();

      expect(imagen()?.getAttribute('alt')).toBe('Foto A');
    });
  });
});
