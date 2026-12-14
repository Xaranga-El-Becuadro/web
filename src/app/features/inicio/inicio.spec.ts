import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let fixture: ComponentFixture<Inicio>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Inicio);
    await fixture.whenStable();
  });

  it('renderiza el título principal y el vídeo provisional', () => {
    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h1')).not.toBeNull();
    expect(elemento.querySelector('app-reproductor-video')).not.toBeNull();
  });
});
