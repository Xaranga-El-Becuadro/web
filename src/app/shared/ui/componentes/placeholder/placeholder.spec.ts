import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Placeholder } from './placeholder';

describe('Placeholder', () => {
  let fixture: ComponentFixture<Placeholder>;

  const caja = () => (fixture.nativeElement as HTMLElement).querySelector('.placeholder');
  const anfitrion = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Placeholder] }).compileComponents();
    fixture = TestBed.createComponent(Placeholder);
    await fixture.whenStable();
  });

  it('se crea', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('por defecto es una imagen decorativa con proporción 3/2', () => {
    expect(caja()?.classList.contains('placeholder--video')).toBe(false);
    expect(caja()?.getAttribute('aria-hidden')).toBe('true');
    expect(caja()?.getAttribute('role')).toBeNull();
    expect(anfitrion().style.getPropertyValue('--proporcion')).toBe('3/2');
    expect(anfitrion().querySelector('.placeholder__descripcion')).toBeNull();
  });

  it('el vídeo aplica el modificador y la proporción 16/9', async () => {
    fixture.componentRef.setInput('tipo', 'video');
    await fixture.whenStable();

    expect(caja()?.classList.contains('placeholder--video')).toBe(true);
    expect(anfitrion().style.getPropertyValue('--proporcion')).toBe('16/9');
  });

  it('pinta un icono SVG oculto a los lectores en imagen y en vídeo', async () => {
    const icono = () => anfitrion().querySelector('svg.placeholder__icono');
    const imagen = icono()?.innerHTML;

    expect(icono()?.getAttribute('aria-hidden')).toBe('true');

    fixture.componentRef.setInput('tipo', 'video');
    await fixture.whenStable();

    expect(icono()?.getAttribute('aria-hidden')).toBe('true');
    expect(icono()?.innerHTML).not.toBe(imagen);
  });

  it('con descripción es una imagen accesible y muestra el texto', async () => {
    fixture.componentRef.setInput('descripcion', 'Foto del grupo');
    await fixture.whenStable();

    expect(caja()?.getAttribute('role')).toBe('img');
    expect(caja()?.getAttribute('aria-label')).toBe('Foto del grupo');
    expect(caja()?.getAttribute('aria-hidden')).toBeNull();
    expect(anfitrion().querySelector('.placeholder__descripcion')?.textContent).toContain(
      'Foto del grupo',
    );
  });

  it('muestra las dimensiones solo si se indican', async () => {
    expect(anfitrion().querySelector('.placeholder__dimensiones')).toBeNull();

    fixture.componentRef.setInput('dimensiones', '1200×675 px');
    await fixture.whenStable();

    expect(anfitrion().querySelector('.placeholder__dimensiones')?.textContent).toContain(
      '1200×675 px',
    );
  });

  it('la proporción indicada manda sobre la del tipo', async () => {
    fixture.componentRef.setInput('proporcion', '9/16');
    await fixture.whenStable();

    expect(anfitrion().style.getPropertyValue('--proporcion')).toBe('9/16');
  });

  it('no es interactivo', () => {
    expect(anfitrion().querySelector('button, a, [tabindex]')).toBeNull();
  });
});
