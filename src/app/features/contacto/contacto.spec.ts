import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { TELEFONO_WHATSAPP } from '@core/config/contacto.config';
import ca from '../../../../public/i18n/ca.json';
import es from '../../../../public/i18n/es.json';
import { Contacto } from './contacto';
import { hoyLocal } from './contacto.validadores';
import { EstadoDisponibilidad } from './disponibilidad.model';
import { CARGADOR_MOCK_DISPONIBILIDAD, CONFIG_DISPONIBILIDAD } from './servicios/disponibilidad';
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

  describe('calendario antes de aparecer', () => {
    beforeEach(() => montar());

    it('reserva su altura con un hueco oculto y no pinta el calendario', () => {
      const reserva = elemento.querySelector('.contacto__calendario-reserva');
      expect(reserva).not.toBeNull();
      expect(reserva?.getAttribute('aria-hidden')).toBe('true');
      expect(elemento.querySelector('app-calendario')).toBeNull();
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
      formulario().controls.tipoEvento.setValue('bautizos' as never);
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

  describe('calendario de disponibilidad', () => {
    const URL_API = 'https://api.ejemplo.test/disponibilidad';
    let http: HttpTestingController;

    /** Simula un observador que da el elemento por visible en cuanto se le pide observarlo. */
    class ObservadorVisible {
      constructor(private readonly callback: IntersectionObserverCallback) {}
      observe(destino: Element): void {
        queueMicrotask(() =>
          this.callback(
            [{ isIntersecting: true, target: destino } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          ),
        );
      }
      unobserve(): void {}
      disconnect(): void {}
    }

    const respuesta = (mes: string, excepciones: Record<number, EstadoDisponibilidad> = {}) => ({
      mes,
      dias: Array.from({ length: new Date(2027, Number(mes.slice(5)), 0).getDate() }, (_, i) => ({
        fecha: `${mes}-${String(i + 1).padStart(2, '0')}`,
        estado: excepciones[i + 1] ?? 'disponible',
      })),
    });

    const pedir = (mes: string) => http.expectOne((r) => r.params.get('mes') === mes);
    const cargar = async (mes: string, excepciones: Record<number, EstadoDisponibilidad> = {}) => {
      pedir(mes).flush(respuesta(mes, excepciones));
      await fixture.whenStable();
    };
    const fallar = async (mes: string) => {
      pedir(mes).flush('fallo', { status: 503, statusText: 'No disponible' });
      await fixture.whenStable();
    };

    const dia = (fecha: string) =>
      elemento.querySelector<HTMLButtonElement>(`[data-fecha="${fecha}"]`)!;
    const marcado = (fecha: string) =>
      dia(fecha).closest('[role="gridcell"]')?.getAttribute('aria-selected');
    const seleccionados = () =>
      elemento.querySelectorAll('[role="gridcell"][aria-selected="true"]').length;
    const control = () => formulario().controls.fecha;

    const rellenarSinFecha = async () => {
      await escribir('nombre', 'Ana');
      await escribir('tipoEvento', 'fallas');
      await escribir('localidad', 'Silla');
    };

    const montarCalendario = async () => {
      // Lunes 15 de marzo de 2027: la ventana del calendario va de 2027-03 a 2028-03.
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2027, 2, 15, 12));
      vi.stubGlobal('IntersectionObserver', ObservadorVisible);
      await TestBed.configureTestingModule({
        imports: [Contacto],
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] }),
          { provide: TELEFONO_WHATSAPP, useValue: '34600000000' },
          { provide: CONFIG_DISPONIBILIDAD, useValue: { url: URL_API, mesesFuturos: 12 } },
          { provide: CARGADOR_MOCK_DISPONIBILIDAD, useValue: null },
        ],
      }).compileComponents();
      const traductor = TestBed.inject(TranslateService);
      traductor.setTranslation('es', es);
      traductor.setTranslation('ca', ca);
      http = TestBed.inject(HttpTestingController);
      abrir = vi.spyOn(TestBed.inject(Whatsapp), 'abrir').mockImplementation(() => undefined);
      fixture = TestBed.createComponent(Contacto);
      elemento = fixture.nativeElement as HTMLElement;
      document.body.appendChild(elemento);
      await fixture.whenStable();
      await vi.waitFor(() => expect(elemento.querySelector('app-calendario')).not.toBeNull());
      await fixture.whenStable();
    };

    beforeEach(() => montarCalendario());

    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    it('se pinta al entrar en pantalla, antes del formulario, y pide el mes actual', () => {
      const calendario = elemento.querySelector('app-calendario')!;
      const formularioEl = elemento.querySelector('form')!;
      expect(
        calendario.compareDocumentPosition(formularioEl) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(elemento.querySelector('.contacto__calendario-reserva')).toBeNull();
      pedir('2027-03');
    });

    it('elegir un día en el calendario rellena el campo fecha y lo marca como tocado', async () => {
      await cargar('2027-03', { 20: 'parcial' });
      dia('2027-03-20').click();
      await fixture.whenStable();

      expect(campo<HTMLInputElement>('fecha').value).toBe('2027-03-20');
      expect(control().touched).toBe(true);
      expect(control().dirty).toBe(true);
      expect(control().valid).toBe(true);
      expect(marcado('2027-03-20')).toBe('true');
    });

    it('escribir la fecha marca el día en el calendario', async () => {
      await cargar('2027-03');
      await escribir('fecha', '2027-03-24');
      expect(marcado('2027-03-24')).toBe('true');
    });

    it('escribir una fecha de otro mes muestra ese mes y lo pide', async () => {
      await cargar('2027-03');
      await escribir('fecha', '2027-06-12');
      expect(elemento.querySelector('.calendario__mes')?.textContent?.trim()).toBe('Junio 2027');
      await cargar('2027-06', { 12: 'parcial' });
      expect(marcado('2027-06-12')).toBe('true');
    });

    it('una fecha fuera de la ventana no se pide ni cambia el calendario', async () => {
      await cargar('2027-03');
      await escribir('fecha', '2099-06-15');
      expect(elemento.querySelector('.calendario__mes')?.textContent?.trim()).toBe('Marzo 2027');
      http.expectNone(() => true);
      expect(control().valid).toBe(true);
    });

    describe('fecha ocupada', () => {
      beforeEach(async () => {
        await cargar('2027-03', { 20: 'ocupado' });
      });

      it('un día ocupado no se puede elegir en el calendario', async () => {
        dia('2027-03-20').click();
        await fixture.whenStable();
        expect(campo<HTMLInputElement>('fecha').value).toBe('');
      });

      it('escrita a mano invalida el campo con fechaOcupada y muestra el error', async () => {
        await escribir('fecha', '2027-03-20');
        await tocar('fecha');
        expect(control().errors).toEqual({ fechaOcupada: true });
        expect(textoError('fecha')).toContain(es.contacto.errores.fechaOcupada);
      });

      it('bloquea el envío aunque el resto del formulario sea válido', async () => {
        await rellenarSinFecha();
        await escribir('fecha', '2027-03-20');
        await enviar();
        expect(abrir).not.toHaveBeenCalled();
        expect(formulario().invalid).toBe(true);
        expect(document.activeElement).toBe(campo('fecha'));
      });

      it('una fecha pasada sigue dando fechaPasada', async () => {
        await escribir('fecha', '2027-03-10');
        await tocar('fecha');
        expect(textoError('fecha')).toContain(es.contacto.errores.fechaPasada);
      });

      it('un día disponible o parcial no invalida', async () => {
        await escribir('fecha', '2027-03-21');
        expect(control().valid).toBe(true);
      });
    });

    it('si el mes llega después de escribir la fecha, se vuelve a validar', async () => {
      await escribir('fecha', '2027-03-20');
      expect(control().valid).toBe(true);
      await cargar('2027-03', { 20: 'ocupado' });
      expect(control().errors).toEqual({ fechaOcupada: true });
    });

    it('un día desconocido (mes aún sin cargar) no invalida y se puede elegir', async () => {
      dia('2027-03-20').click();
      await fixture.whenStable();
      expect(campo<HTMLInputElement>('fecha').value).toBe('2027-03-20');
      expect(control().valid).toBe(true);
      pedir('2027-03');
    });

    it('si la disponibilidad falla, el formulario sigue operativo y ningún día es disponible', async () => {
      await fallar('2027-03');
      expect(elemento.querySelectorAll('[data-fecha].calendario__dia--disponible')).toHaveLength(0);

      await rellenarSinFecha();
      await escribir('fecha', '2027-03-20');
      expect(control().valid).toBe(true);
      await enviar();

      expect(abrir).toHaveBeenCalledTimes(1);
    });

    it('el mensaje de WhatsApp lleva la fecha elegida en el calendario', async () => {
      await cargar('2027-03');
      dia('2027-03-20').click();
      await rellenarSinFecha();
      await enviar();

      const texto = decodeURIComponent((abrir.mock.calls[0][0] as string).split('?text=')[1]);
      expect(texto).toContain('📅 Fecha: 20/03/2027');
    });

    it('Cancelar vacía la fecha y quita la selección del calendario', async () => {
      await cargar('2027-03');
      dia('2027-03-20').click();
      await fixture.whenStable();
      expect(seleccionados()).toBe(1);

      elemento
        .querySelector<HTMLButtonElement>('.contacto__acciones button[type="button"]')!
        .click();
      await fixture.whenStable();

      expect(campo<HTMLInputElement>('fecha').value).toBe('');
      expect(seleccionados()).toBe(0);
    });

    it('enviar quita la selección del calendario', async () => {
      await cargar('2027-03');
      dia('2027-03-20').click();
      await rellenarSinFecha();
      await enviar();

      expect(abrir).toHaveBeenCalledTimes(1);
      expect(campo<HTMLInputElement>('fecha').value).toBe('');
      expect(seleccionados()).toBe(0);
    });
  });
});
