import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Imagen } from './imagen';

describe('Imagen', () => {
  let fixture: ComponentFixture<Imagen>;

  const anfitrion = () => fixture.nativeElement as HTMLElement;
  const img = () => anfitrion().querySelector('img');
  const boton = () => anfitrion().querySelector('button');
  const placeholder = () => anfitrion().querySelector('app-placeholder');

  const poner = async (entradas: Record<string, unknown>) => {
    for (const [nombre, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nombre, valor);
    }
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Imagen],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Imagen);
    fixture.componentRef.setInput('alt', 'Foto del grupo');
    await fixture.whenStable();
  });

  it('con ruta pinta un <img> con su alt y sin placeholder', async () => {
    await poner({ origen: 'images/galeria/demo.jpg' });

    expect(img()?.getAttribute('src')).toBe('images/galeria/demo.jpg');
    expect(img()?.getAttribute('alt')).toBe('Foto del grupo');
    expect(placeholder()).toBeNull();
  });

  it('sin ruta no hay <img> y se muestra el placeholder', () => {
    expect(img()).toBeNull();
    expect(placeholder()).not.toBeNull();
  });

  it('con ruta vacía tampoco hay <img>', async () => {
    await poner({ origen: '' });

    expect(img()).toBeNull();
    expect(placeholder()).not.toBeNull();
  });

  it('un error de carga muestra el placeholder', async () => {
    await poner({ origen: 'images/roto.jpg' });

    img()?.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(img()).toBeNull();
    expect(placeholder()).not.toBeNull();
  });

  it('al cambiar la ruta se recupera del error', async () => {
    await poner({ origen: 'images/roto.jpg' });
    img()?.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    await poner({ origen: 'images/bueno.jpg' });

    expect(img()?.getAttribute('src')).toBe('images/bueno.jpg');
    expect(placeholder()).toBeNull();
  });

  it('aplica la proporción y el ajuste', async () => {
    await poner({ origen: 'a.jpg', proporcion: '4/5', ajuste: 'contain' });

    expect(anfitrion().style.getPropertyValue('--proporcion')).toBe('4/5');
    expect(img()?.style.objectFit).toBe('contain');
  });

  it('por defecto es diferida y sin prioridad', async () => {
    await poner({ origen: 'a.jpg' });

    expect(img()?.getAttribute('loading')).toBe('lazy');
    expect(img()?.hasAttribute('fetchpriority')).toBe(false);
    expect(img()?.getAttribute('decoding')).toBe('async');
  });

  it('con prioridad carga de inmediato y con fetchpriority alto', async () => {
    await poner({ origen: 'a.jpg', prioridad: true });

    expect(img()?.getAttribute('loading')).toBe('eager');
    expect(img()?.getAttribute('fetchpriority')).toBe('high');
  });

  it('no ofrece ampliar si no es ampliable', async () => {
    await poner({ origen: 'a.jpg' });
    img()?.dispatchEvent(new Event('load'));
    await fixture.whenStable();

    expect(boton()).toBeNull();
  });

  it('no ofrece ampliar hasta que la imagen está cargada', async () => {
    await poner({ origen: 'a.jpg', ampliable: true });

    expect(boton()).toBeNull();
  });

  it('emite ampliar al pulsar el botón de una imagen cargada', async () => {
    let emitido = 0;
    fixture.componentInstance.ampliar.subscribe(() => emitido++);
    await poner({ origen: 'a.jpg', ampliable: true });
    img()?.dispatchEvent(new Event('load'));
    await fixture.whenStable();

    expect(boton()?.getAttribute('type')).toBe('button');
    expect(boton()?.getAttribute('aria-label')).toBe('multimedia.ampliar');

    boton()?.click();

    expect(emitido).toBe(1);
  });

  it('sin imagen o con error no hay botón de ampliar', async () => {
    await poner({ ampliable: true });

    expect(boton()).toBeNull();

    await poner({ origen: 'roto.jpg' });
    img()?.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(boton()).toBeNull();
  });
});
