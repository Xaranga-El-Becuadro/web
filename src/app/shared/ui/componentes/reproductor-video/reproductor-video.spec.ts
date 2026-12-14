import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReproductorVideo } from './reproductor-video';

describe('ReproductorVideo', () => {
  let fixture: ComponentFixture<ReproductorVideo>;
  let elemento: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ReproductorVideo] }).compileComponents();
    fixture = TestBed.createComponent(ReproductorVideo);
    elemento = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('titulo', 'Vídeo pendiente');
    await fixture.whenStable();
  });

  it('muestra un placeholder cuando no hay origen', () => {
    expect(elemento.querySelector('app-placeholder')).not.toBeNull();
    expect(elemento.querySelector('video')).toBeNull();
  });

  it('muestra el vídeo cuando hay origen', async () => {
    fixture.componentRef.setInput('origen', 'videos/inicio/demo.mp4');
    await fixture.whenStable();

    expect(elemento.querySelector('video')).not.toBeNull();
    expect(elemento.querySelector('app-placeholder')).toBeNull();
  });
});
