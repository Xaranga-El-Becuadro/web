import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { TELEFONO_WHATSAPP } from '@core/config/contacto.config';
import ca from '../../../../public/i18n/ca.json';
import es from '../../../../public/i18n/es.json';
import { Contacto } from './contacto';
import { hoyLocal } from './contacto.validadores';
import { Whatsapp } from './servicios/whatsapp';

const FUTURO = '2099-06-15';

function diaRelativo(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

describe('Contacto', () => {
  let fixture: ComponentFixture<Contacto>;
  let elemento: HTMLElement;
  let abrir: ReturnType<typeof vi.spyOn>;

  const campo = <T extends HTMLElement>(nombre: string) =>
    elemento.querySelector<T>(`#contacto-${nombre}`)!;
  const formulario = () => fixture.componentInstance['formulario'];

  const escribir = async (nombre: string, valor: string) => {
    const control = campo<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(nombre);
    control.value = valor;
    control.dispatchEvent(new Event(control instanceof HTMLSelectElement ? 'change' : 'input'));
    await fixture.whenStable();
  };

  const tocar = async (nombre: string) => {
    campo(nombre).dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  };

  const enviar = async () => {
    elemento.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };

  const rellenarValido = async () => {
    await escribir('nombre', 'Ana');
    await escribir('tipoEvento', 'fallas');
    await escribir('fecha', FUTURO);
    await escribir('localidad', 'Silla');
  };

  const textoError = (nombre: string) =>
    elemento.querySelector(`#contacto-${nombre}-error`)?.textContent?.replace(/\s+/g, ' ').trim();

  const montar = async (telefono = '34600000000') => {
    await TestBed.configureTestingModule({
      imports: [Contacto],
      providers: [
        provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] }),
        { provide: TELEFONO_WHATSAPP, useValue: telefono },
      ],
    }).compileComponents();
    const traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    abrir = vi.spyOn(TestBed.inject(Whatsapp), 'abrir').mockImplementation(() => undefined);
    fixture = TestBed.createComponent(Contacto);
    elemento = fixture.nativeElement as HTMLElement;
    document.body.appendChild(elemento);
    await fixture.whenStable();
  };

  afterEach(() => {
    elemento?.remove();
    vi.restoreAllMocks();
  });

  describe('estado inicial', () => {
    beforeEach(() => montar());

    it('se crea y pinta el título y la descripción', () => {
      expect(elemento.querySelector('h2')?.textContent?.trim()).toBe(es.contacto.titulo);
      expect(elemento.textContent).toContain(es.contacto.descripcion);
    });

    it('no muestra ningún error y la duración es «por determinar»', () => {
      expect(elemento.querySelectorAll('[id$="-error"]').length).toBe(0);
      expect(elemento.querySelectorAll('[aria-invalid]').length).toBe(0);
      expect(campo<HTMLSelectElement>('duracion').value).toBe('por-determinar');
    });

    it('el atributo min de la fecha es hoy en local', () => {
      expect(campo('fecha').getAttribute('min')).toBe(hoyLocal());
    });

    it('cada campo tiene una etiqueta cuyo for coincide con su id', () => {
      const etiquetas = [...elemento.querySelectorAll('label')];

      expect(etiquetas.length).toBe(7);
      for (const etiqueta of etiquetas) {
        const id = etiqueta.getAttribute('for')!;
        expect(elemento.querySelectorAll(`#${id}`).length).toBe(1);
      }
    });

    it('los obligatorios llevan required y aria-required y los opcionales no', () => {
      for (const nombre of ['nombre', 'tipoEvento', 'fecha', 'localidad']) {
        expect(campo(nombre).getAttribute('aria-required')).toBe('true');
      }
      for (const nombre of ['hora', 'duracion', 'observaciones']) {
        expect(campo(nombre).getAttribute('aria-required')).toBeNull();
      }
    });

    it('sin tocar nada muestra el texto informativo y no el aviso', () => {
      expect(elemento.textContent).toContain(es.contacto.infoWhatsapp);
      expect(elemento.querySelector('[role="alert"]')).toBeNull();
    });
  });

  describe('validación', () => {
    beforeEach(() => montar());

    it('un campo obligatorio vacío muestra el error al salir de él, no antes', async () => {
      expect(textoError('nombre')).toBeUndefined();

      await tocar('nombre');

      expect(textoError('nombre')).toContain(es.contacto.errores.requerido);
      expect(campo('nombre').getAttribute('aria-invalid')).toBe('true');
      expect(campo('nombre').getAttribute('aria-describedby')).toBe('contacto-nombre-error');
    });

    it('el error lleva un prefijo accesible y un icono oculto', async () => {
      await tocar('nombre');
      const error = elemento.querySelector('#contacto-nombre-error')!;

      expect(error.querySelector('.g-visually-hidden')?.textContent?.trim()).toBe('Error:');
      expect(error.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    it.each([
      ['nombre', '   ', es.contacto.errores.soloEspacios],
      ['nombre', 'a', 'Escribe al menos 2 caracteres.'],
      ['nombre', 'a'.repeat(81), 'No puede superar los 80 caracteres.'],
      ['localidad', ' ', es.contacto.errores.soloEspacios],
      ['localidad', 'a', 'Escribe al menos 2 caracteres.'],
      ['localidad', 'a'.repeat(101), 'No puede superar los 100 caracteres.'],
    ])('%s con %j muestra «%s»', async (nombre, valor, esperado) => {
      await escribir(nombre, valor);
      await tocar(nombre);

      expect(textoError(nombre)).toContain(esperado);
    });

    it('los extremos de longitud son válidos, también con espacios alrededor', async () => {
      await escribir('nombre', '  ab  ');
      await tocar('nombre');
      await escribir('localidad', 'a'.repeat(100));
      await tocar('localidad');

      expect(textoError('nombre')).toBeUndefined();
      expect(textoError('localidad')).toBeUndefined();
    });

    it('admite acentos, apóstrofes y guiones en el nombre y la localidad', async () => {
      await escribir('nombre', "Josep-Àngel d'Or");
      await escribir('localidad', "l'Alcúdia de Crespins");
      await tocar('nombre');
      await tocar('localidad');

      expect(formulario().controls.nombre.valid).toBe(true);
      expect(formulario().controls.localidad.valid).toBe(true);
    });

    it('la fecha de ayer es inválida y la de hoy y mañana válidas', async () => {
      await escribir('fecha', diaRelativo(-1));
      await tocar('fecha');
      expect(textoError('fecha')).toContain(es.contacto.errores.fechaPasada);

      await escribir('fecha', diaRelativo(0));
      expect(formulario().controls.fecha.valid).toBe(true);

      await escribir('fecha', diaRelativo(1));
      expect(formulario().controls.fecha.valid).toBe(true);
    });

    it('el tipo de evento y la fecha vacíos son obligatorios', async () => {
      await tocar('tipoEvento');
      await tocar('fecha');

      expect(textoError('tipoEvento')).toContain(es.contacto.errores.requerido);
      expect(textoError('fecha')).toContain(es.contacto.errores.requerido);
    });

    it('un tipo de evento inexistente es opción inválida', () => {
      formulario().controls.tipoEvento.setValue('bodas' as never);
      formulario().controls.tipoEvento.markAsTouched();

      expect(formulario().controls.tipoEvento.errors).toEqual({ opcionInvalida: true });
    });

    it('hora, duración y observaciones vacías no dan error', async () => {
      await tocar('hora');
      await tocar('duracion');
      await tocar('observaciones');

      expect(elemento.querySelectorAll('[id$="-error"]').length).toBe(0);
    });

    it('el contador sigue la longitud, maxlength es 500 y se admiten saltos de línea', async () => {
      await escribir('observaciones', 'hola\nmundo');

      expect(campo('observaciones').getAttribute('maxlength')).toBe('500');
      expect(elemento.querySelector('#contacto-observaciones-contador')?.textContent).toContain(
        '10 / 500 caracteres',
      );
      expect(campo('observaciones').getAttribute('aria-describedby')).toContain(
        'contacto-observaciones-contador',
      );
    });

    it('más de 500 caracteres da error de longitud máxima', async () => {
      await escribir('observaciones', 'a'.repeat(501));
      await tocar('observaciones');

      expect(textoError('observaciones')).toContain('No puede superar los 500 caracteres.');
      expect(campo('observaciones').getAttribute('aria-describedby')).toBe(
        'contacto-observaciones-contador contacto-observaciones-error',
      );
    });
  });

  describe('envío', () => {
    describe('con teléfono', () => {
      beforeEach(() => montar());

      it('un formulario válido abre WhatsApp una vez con el enlace correcto', async () => {
        await rellenarValido();
        await escribir('hora', '18:30');
        await escribir('duracion', '2h');
        await escribir('observaciones', '  Con pasacalles  ');

        await enviar();

        expect(abrir).toHaveBeenCalledTimes(1);
        const enlace = abrir.mock.calls[0][0] as string;
        expect(enlace.startsWith('https://wa.me/34600000000?text=')).toBe(true);
        expect(decodeURIComponent(enlace.split('?text=')[1])).toBe(
          [
            '¡Hola, Xaranga El Becuadro! 🎺',
            '',
            'Me gustaría solicitar un presupuesto para una actuación.',
            '',
            '👤 Nombre: Ana',
            '🎉 Evento: Fallas',
            '📅 Fecha: 15/06/2099',
            '📍 Localidad: Silla',
            '🕐 Hora de inicio: 18:30',
            '⏳ Duración: 2 horas',
            '',
            '📝 Observaciones: Con pasacalles',
            '',
            '¡Muchas gracias!',
          ].join('\n'),
        );
      });

      it('el botón es de tipo submit y envía el formulario', async () => {
        await rellenarValido();

        expect(elemento.querySelector('button')?.getAttribute('type')).toBe('submit');
        await enviar();

        expect(abrir).toHaveBeenCalledTimes(1);
      });

      it('un formulario inválido no abre nada, muestra todos los errores y enfoca el primero', async () => {
        await escribir('nombre', 'Ana');

        await enviar();

        expect(abrir).not.toHaveBeenCalled();
        expect(formulario().touched).toBe(true);
        expect(textoError('tipoEvento')).toContain(es.contacto.errores.requerido);
        expect(textoError('fecha')).toContain(es.contacto.errores.requerido);
        expect(textoError('localidad')).toContain(es.contacto.errores.requerido);
        expect(document.activeElement).toBe(campo('tipoEvento'));
        expect(campo('tipoEvento').getAttribute('aria-invalid')).toBe('true');
        expect(campo('tipoEvento').getAttribute('aria-describedby')).toBe(
          'contacto-tipoEvento-error',
        );
        expect(campo('nombre').getAttribute('aria-invalid')).toBeNull();
      });

      it('con el formulario vacío el foco va al nombre', async () => {
        await enviar();

        expect(document.activeElement).toBe(campo('nombre'));
      });

      it('no escribe en localStorage ni sessionStorage ni usa console', async () => {
        const local = vi.spyOn(Storage.prototype, 'setItem');
        const consola = (['log', 'warn', 'error', 'info', 'debug'] as const).map((metodo) =>
          vi.spyOn(console, metodo),
        );
        await rellenarValido();

        await enviar();

        expect(local).not.toHaveBeenCalled();
        for (const espia of consola) {
          expect(espia).not.toHaveBeenCalled();
        }
      });
    });

    describe('sin teléfono', () => {
      beforeEach(() => montar(''));

      it('un formulario válido no abre nada y muestra el aviso en un role=alert', async () => {
        await rellenarValido();

        await enviar();

        expect(abrir).not.toHaveBeenCalled();
        const aviso = elemento.querySelector('[role="alert"]');
        expect(aviso?.textContent).toContain(es.contacto.sinWhatsapp);
        expect(elemento.textContent).not.toContain(es.contacto.infoWhatsapp);
      });

      it('el aviso desaparece al volver a enviar un formulario inválido', async () => {
        await rellenarValido();
        await enviar();
        await escribir('nombre', '');

        await enviar();

        expect(elemento.querySelector('[role="alert"]')).toBeNull();
      });
    });
  });

  describe('cancelar y vaciado', () => {
    beforeEach(() => montar());

    const rellenarTodo = async () => {
      await rellenarValido();
      await escribir('hora', '18:30');
      await escribir('duracion', '2h');
      await escribir('observaciones', 'Con pasacalles');
    };

    it('el botón Cancelar vacía los campos, restablece la duración y quita los errores', async () => {
      await rellenarTodo();
      await escribir('nombre', '');
      await tocar('nombre');
      expect(textoError('nombre')).toBeDefined();

      const cancelar = [...elemento.querySelectorAll('button')].find((b) => b.type === 'button')!;
      cancelar.click();
      await fixture.whenStable();

      expect(cancelar.textContent?.trim()).toBe(es.contacto.cancelar);
      for (const nombre of [
        'nombre',
        'tipoEvento',
        'fecha',
        'localidad',
        'hora',
        'observaciones',
      ]) {
        expect(campo<HTMLInputElement>(nombre).value).toBe('');
      }
      expect(campo<HTMLSelectElement>('duracion').value).toBe('por-determinar');
      expect(elemento.querySelectorAll('[id$="-error"]').length).toBe(0);
      expect(abrir).not.toHaveBeenCalled();
    });

    it('tras enviar un formulario válido los campos quedan vacíos', async () => {
      await rellenarTodo();

      await enviar();

      expect(abrir).toHaveBeenCalledTimes(1);
      expect(campo<HTMLInputElement>('nombre').value).toBe('');
      expect(campo<HTMLSelectElement>('tipoEvento').value).toBe('');
      expect(elemento.querySelectorAll('[id$="-error"]').length).toBe(0);
    });

    it('Cancelar no envía el formulario', () => {
      const cancelar = [...elemento.querySelectorAll('button')].find((b) => b.type === 'button')!;

      expect(cancelar.type).toBe('button');
    });
  });

  describe('idioma', () => {
    beforeEach(() => montar());

    it('cambiar de idioma conserva los valores y retraduce etiquetas, opciones y errores', async () => {
      await escribir('nombre', 'Ana');
      await escribir('tipoEvento', 'fallas');
      await tocar('localidad');
      expect(textoError('localidad')).toContain(es.contacto.errores.requerido);

      await TestBed.inject(TranslateService).use('ca');
      await fixture.whenStable();

      expect(campo<HTMLInputElement>('nombre').value).toBe('Ana');
      expect(campo<HTMLSelectElement>('tipoEvento').value).toBe('fallas');
      expect(elemento.querySelector('label[for="contacto-fecha"]')?.textContent).toContain(
        ca.contacto.etiquetas.fecha,
      );
      expect(textoError('localidad')).toContain(ca.contacto.errores.requerido);
      expect(elemento.querySelector('h2')?.textContent?.trim()).toBe(ca.contacto.titulo);
      expect(
        [...campo('tipoEvento').querySelectorAll('option')].map((o) => o.textContent?.trim()),
      ).toContain('Falles');
    });

    it('el mensaje sale en el idioma activo al enviar', async () => {
      await rellenarValido();
      await TestBed.inject(TranslateService).use('ca');
      await fixture.whenStable();

      await enviar();

      const texto = decodeURIComponent((abrir.mock.calls[0][0] as string).split('?text=')[1]);
      expect(texto).toContain(ca.contacto.mensaje.saludo);
      expect(texto).toContain('🎉 Esdeveniment: Falles');
    });
  });
});
