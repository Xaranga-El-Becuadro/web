import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import es from '../../../../public/i18n/es.json';
import ca from '../../../../public/i18n/ca.json';
import { Nosotros } from './nosotros';

const PARRAFO1 = {
  es: 'Somos Xaranga El Becuadro, un grupo de jóvenes músicos de Silla (Valencia) que compartimos dos grandes pasiones: la música y la fiesta.',
  ca: 'Som Xaranga El Becuadro, un grup de músics joves de Silla (València) que compartim dos grans passions: la música i la festa.',
};
const DESTACADOS = {
  es: ['Xaranga El Becuadro', 'Silla (Valencia)', 'la música y la fiesta'],
  ca: ['Xaranga El Becuadro', 'Silla (València)', 'la música i la festa'],
};
const PARRAFOS = {
  es: [
    'Somos más de una decena de amigos que disfrutamos tocando juntos, recorriendo las calles y haciendo que la gente se lo pase tan bien como nosotros. Nuestra amistad, las ganas de pasarlo bien y la energía que ponemos en cada actuación son lo que nos caracteriza.',
    'Nos encanta estar cerca del público, cantar, bailar y convertir cada actuación en una experiencia para recordar.',
  ],
  ca: [
    "Som més d'una desena d'amics que disfrutem tocant junts, recorrent els carrers i fent que la gent s'ho passe tan bé com nosaltres. La nostra amistat, les ganes de passar-ho bé i l'energia que posem en cada actuació són el que ens caracteritza.",
    'Ens encanta estar prop del públic, cantar, ballar i convertir cada actuació en una experiència per a recordar.',
  ],
};
const FRASE = {
  es: 'Porque si nosotros nos lo pasamos bien, tú también.',
  ca: 'Perquè si nosaltres ens ho passem bé, tu també.',
};
const TITULO = { es: '¿Quiénes somos?', ca: 'Qui som?' };

const normalizar = (texto: string | null | undefined) =>
  (texto ?? '')
    .replace(/\s+/g, ' ')
    .replace(/ ([.,:])/g, '$1')
    .trim();

describe('Nosotros', () => {
  let fixture: ComponentFixture<Nosotros>;
  const showModalOriginal = HTMLDialogElement.prototype.showModal;
  const closeOriginal = HTMLDialogElement.prototype.close;

  const anfitrion = () => fixture.nativeElement as HTMLElement;
  const todos = (selector: string) => Array.from(anfitrion().querySelectorAll(selector));

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    await TestBed.configureTestingModule({
      imports: [Nosotros],
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    }).compileComponents();
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    fixture = TestBed.createComponent(Nosotros);
    await fixture.whenStable();
  });

  afterEach(() => {
    HTMLDialogElement.prototype.showModal = showModalOriginal;
    HTMLDialogElement.prototype.close = closeOriginal;
  });

  const cambiarIdioma = async (idioma: 'es' | 'ca') => {
    await TestBed.inject(TranslateService).use(idioma);
    await fixture.whenStable();
  };

  const conFoto = async () => {
    fixture.componentRef.setInput('foto', '/images/nosotros/grupo.webp');
    await fixture.whenStable();
    anfitrion().querySelector('app-imagen img')?.dispatchEvent(new Event('load'));
    await fixture.whenStable();
  };

  it('se crea', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  for (const idioma of ['es', 'ca'] as const) {
    describe(`en ${idioma}`, () => {
      beforeEach(() => cambiarIdioma(idioma));

      it('tiene un único h2 con el título', () => {
        const titulos = todos('h2');

        expect(titulos.length).toBe(1);
        expect(normalizar(titulos[0].textContent)).toBe(TITULO[idioma]);
      });

      it('muestra el texto completo de cada párrafo', () => {
        const parrafos = todos('.nosotros__parrafo').map((p) => normalizar(p.textContent));

        expect(parrafos).toEqual([PARRAFO1[idioma], ...PARRAFOS[idioma]]);
      });

      it('resalta los tres destacados en strong', () => {
        const destacados = todos('strong.nosotros__destacado').map((s) =>
          normalizar(s.textContent),
        );

        expect(destacados).toEqual(DESTACADOS[idioma]);
      });

      it('muestra la frase destacada', () => {
        expect(normalizar(anfitrion().querySelector('.nosotros__frase')?.textContent)).toBe(
          FRASE[idioma],
        );
      });
    });
  }

  it('cambia de idioma sin recargar', async () => {
    await cambiarIdioma('es');
    expect(normalizar(anfitrion().querySelector('h2')?.textContent)).toBe(TITULO.es);

    await cambiarIdioma('ca');
    expect(normalizar(anfitrion().querySelector('h2')?.textContent)).toBe(TITULO.ca);
  });

  it('no lleva el fondo alternativo', () => {
    expect(anfitrion().querySelector('section')?.classList.contains('l-section--alt')).toBe(false);
  });

  it('la foto usa la proporción grupal 3/2', () => {
    const imagen = anfitrion().querySelector<HTMLElement>('app-imagen');

    expect(imagen).not.toBeNull();
    expect(imagen?.style.getPropertyValue('--proporcion')).toBe('3/2');
  });

  describe('sin foto', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('foto', null);
      await fixture.whenStable();
    });

    it('muestra el placeholder y ningún img ni botón de ampliar', () => {
      expect(anfitrion().querySelector('app-placeholder')).not.toBeNull();
      expect(todos('img').length).toBe(0);
      expect(todos('.imagen__ampliar').length).toBe(0);
    });

    it('no tiene elementos enfocables', () => {
      expect(todos('button, a[href], input, select, textarea, [tabindex]').length).toBe(0);
    });
  });

  describe('con foto', () => {
    beforeEach(conFoto);

    it('muestra un img diferido con el alt traducido', () => {
      const img = anfitrion().querySelector('app-imagen img');

      expect(img?.getAttribute('loading')).toBe('lazy');
      expect(img?.getAttribute('alt')).toBe(es.nosotros.imagenAlt);
      expect(anfitrion().querySelector('app-placeholder')).toBeNull();
    });

    it('al ampliar abre el visor con esa imagen, sin navegar', async () => {
      const dialogo = anfitrion().querySelector('dialog') as HTMLDialogElement;
      const url = window.location.href;

      anfitrion().querySelector<HTMLButtonElement>('.imagen__ampliar')?.click();
      await fixture.whenStable();

      expect(dialogo.hasAttribute('open')).toBe(true);
      const ampliada = dialogo.querySelector('img');
      expect(ampliada?.getAttribute('src')).toBe('/images/nosotros/grupo.webp');
      expect(ampliada?.getAttribute('alt')).toBe(es.nosotros.imagenAlt);
      expect(window.location.href).toBe(url);
    });
  });
});
