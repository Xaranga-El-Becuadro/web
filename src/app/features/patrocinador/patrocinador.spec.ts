import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Patrocinador } from './patrocinador';

describe('Patrocinador', () => {
  let fixture: ComponentFixture<Patrocinador>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Patrocinador],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    fixture = TestBed.createComponent(Patrocinador);
    await fixture.whenStable();
  });

  it('muestra el estado vacío mientras no haya patrocinadores', () => {
    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h2')).not.toBeNull();
    expect(elemento.querySelector('.patrocinador__vacio')).not.toBeNull();
  });
});
