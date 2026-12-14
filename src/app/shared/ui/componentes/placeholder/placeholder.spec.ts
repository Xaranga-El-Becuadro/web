import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Placeholder } from './placeholder';

describe('Placeholder', () => {
  let fixture: ComponentFixture<Placeholder>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Placeholder] }).compileComponents();
    fixture = TestBed.createComponent(Placeholder);
    fixture.componentRef.setInput('etiqueta', 'Imagen pendiente');
    await fixture.whenStable();
  });

  it('muestra la etiqueta accesible', () => {
    const caja = (fixture.nativeElement as HTMLElement).querySelector('.placeholder');

    expect(caja?.getAttribute('aria-label')).toBe('Imagen pendiente');
    expect(caja?.textContent).toContain('Imagen pendiente');
  });

  it('aplica el modificador de vídeo', async () => {
    fixture.componentRef.setInput('tipo', 'video');
    await fixture.whenStable();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.placeholder--video'),
    ).not.toBeNull();
  });
});
