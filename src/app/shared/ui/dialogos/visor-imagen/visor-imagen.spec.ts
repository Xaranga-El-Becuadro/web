import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VisorImagen } from './visor-imagen';

describe('VisorImagen', () => {
  let fixture: ComponentFixture<VisorImagen>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [VisorImagen] }).compileComponents();
    fixture = TestBed.createComponent(VisorImagen);
    fixture.componentRef.setInput('origen', 'images/galeria/demo.jpg');
    fixture.componentRef.setInput('descripcion', 'Imagen de prueba');
    fixture.componentRef.setInput('etiquetaCerrar', 'Cerrar');
    await fixture.whenStable();
  });

  it('muestra la imagen con su descripción', () => {
    const imagen = (fixture.nativeElement as HTMLElement).querySelector('img');

    expect(imagen?.getAttribute('alt')).toBe('Imagen de prueba');
  });

  it('emite cerrar al pulsar el botón', () => {
    let cerrado = false;
    fixture.componentInstance.cerrar.subscribe(() => (cerrado = true));

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(cerrado).toBe(true);
  });
});
