import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { TELEFONO_WHATSAPP } from '@core/config/contacto.config';
import ca from '../../../../public/i18n/ca.json';
import es from '../../../../public/i18n/es.json';
import { Contacto, ESPERA_HORARIOS_MS } from './contacto';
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

  /** Elige una duración por el texto de su opción, p. ej. «2 h 30 min». */
  const elegirDuracion = async (texto: string) => {
    const lista = campo<HTMLSelectElement>('duracion');
    const opcion = [...lista.options].find((o) => o.textContent?.trim() === texto)!;
    lista.value = opcion.value;
    lista.dispatchEvent(new Event('change'));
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
    await elegirDuracion('2 h');
    await escribir('hora', '18:30');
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

    it('no muestra ningún error y la duración empieza sin elegir', () => {
      expect(elemento.querySelectorAll('[id$="-error"]').length).toBe(0);
      expect(elemento.querySelectorAll('[aria-invalid]').length).toBe(0);
      expect(formulario().controls.duracion.value).toBeNull();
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
      for (const nombre of ['nombre', 'tipoEvento', 'fecha', 'duracion', 'hora', 'localidad']) {
        expect(campo(nombre).getAttribute('aria-required')).toBe('true');
      }
      for (const nombre of ['observaciones']) {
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

    it('las observaciones vacías no dan error', async () => {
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
            '⏳ Duración: 2 h',
            '🏁 Finalización: 15/06/2099 20:30',
            '',
            '⚠️ Consulta excepcional: no se ha podido comprobar',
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
      expect(formulario().controls.duracion.value).toBeNull();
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
    const URL_HORARIOS = 'https://api.ejemplo.test/horarios';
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
      await elegirDuracion('2 h');
    };

    const montarCalendario = async () => {
      // Lunes 15 de marzo de 2027: la ventana del calendario va de 2027-03 a 2028-03.
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
      vi.setSystemTime(new Date(2027, 2, 15, 12));
      vi.stubGlobal('IntersectionObserver', ObservadorVisible);
      await TestBed.configureTestingModule({
        imports: [Contacto],
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] }),
          { provide: TELEFONO_WHATSAPP, useValue: '34600000000' },
          {
            provide: CONFIG_DISPONIBILIDAD,
            useValue: { url: URL_API, urlHorarios: URL_HORARIOS, mesesFuturos: 12 },
          },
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
      await fallar('2027-03'); // al elegir la fecha se reintenta el mes
      expect(control().valid).toBe(true);
      await escribir('hora', '18:30');
      await enviar();

      expect(abrir).toHaveBeenCalledTimes(1);
    });

    it('el mensaje de WhatsApp lleva la fecha elegida en el calendario', async () => {
      await cargar('2027-03');
      dia('2027-03-20').click();
      await rellenarSinFecha();
      vi.advanceTimersByTime(ESPERA_HORARIOS_MS);
      await fixture.whenStable();
      http
        .expectOne((r) => r.url === URL_HORARIOS)
        .flush({ fecha: '2027-03-20', duracion: 120, horariosDisponibles: ['18:30'] });
      await fixture.whenStable();
      await escribir('hora', '18:30');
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
      vi.advanceTimersByTime(ESPERA_HORARIOS_MS);
      await fixture.whenStable();
      http
        .expectOne((r) => r.url === URL_HORARIOS)
        .flush({ fecha: '2027-03-20', duracion: 120, horariosDisponibles: ['18:30'] });
      await fixture.whenStable();
      await escribir('hora', '18:30');
      await enviar();

      expect(abrir).toHaveBeenCalledTimes(1);
      expect(campo<HTMLInputElement>('fecha').value).toBe('');
      expect(seleccionados()).toBe(0);
    });

    describe('horas disponibles', () => {
      const horarios = () => http.match((r) => r.url === URL_HORARIOS);
      const nadaPedido = () => http.expectNone((r) => r.url === URL_HORARIOS);

      /** Deja pasar la espera previa a la consulta de las horas. */
      const esperar = async () => {
        vi.advanceTimersByTime(ESPERA_HORARIOS_MS);
        await fixture.whenStable();
      };

      const responder = async (duracion: number, horas: string[], fecha = '2027-03-20') => {
        await fixture.whenStable();
        await esperar();
        const peticion = http.expectOne(
          (r) =>
            r.url === URL_HORARIOS &&
            r.params.get('fecha') === fecha &&
            r.params.get('duracion') === String(duracion),
        );
        peticion.flush({ fecha, duracion, horariosDisponibles: horas });
        await fixture.whenStable();
      };

      const select = () => campo<HTMLSelectElement>('hora');
      const opciones = () => [...select().querySelectorAll('option')].map((o) => o.value);
      const ayuda = () => elemento.querySelector('#contacto-hora-ayuda')!.textContent!.trim();
      const resumen = () =>
        elemento.querySelector('.contacto__resumen')?.textContent?.replace(/\s+/g, ' ').trim();
      const botonConsulta = () =>
        [...elemento.querySelectorAll<HTMLButtonElement>('.contacto__boton-consulta')][0];
      const mensaje = () =>
        decodeURIComponent((abrir.mock.calls[0][0] as string).split('?text=')[1]);

      /** Mes cargado, fecha del 20 elegida y duración de 2 h, con las horas ya recibidas. */
      const conHoras = async (horas = ['10:00', '18:30', '23:00']) => {
        await cargar('2027-03');
        dia('2027-03-20').click();
        await rellenarSinFecha();
        await responder(120, horas);
      };

      it('sin fecha ni duración la hora está bloqueada y lo explica', async () => {
        await cargar('2027-03');
        expect(select().matches(':disabled')).toBe(true);
        expect(ayuda()).toBe(es.contacto.hora.ayuda);
        expect(opciones()).toEqual(['']);
        await esperar();
        nadaPedido();
      });

      it('con una fecha pero sin duración no pide nada', async () => {
        await cargar('2027-03');
        dia('2027-03-20').click();
        await esperar();
        nadaPedido();
        expect(select().matches(':disabled')).toBe(true);
      });

      it('con una duración sin elegir o de más de 24 h no pide nada', async () => {
        await cargar('2027-03');
        dia('2027-03-20').click();
        await fixture.whenStable();
        await esperar();
        nadaPedido();
        await elegirDuracion('Más de 24 horas');
        await esperar();
        nadaPedido();
      });

      it('con una fecha inválida o ocupada no pide nada', async () => {
        await cargar('2027-03', { 20: 'ocupado' });
        await rellenarSinFecha();
        await escribir('fecha', '2027-03-20');
        await esperar();
        nadaPedido();
        await escribir('fecha', '2027-03-10');
        await esperar();
        nadaPedido();
      });

      it('con fecha y duración válidas pide las horas una vez, tras la espera', async () => {
        await cargar('2027-03');
        dia('2027-03-20').click();
        await rellenarSinFecha();

        expect(horarios()).toHaveLength(0);
        expect(ayuda()).toBe(es.contacto.hora.buscando);
        vi.advanceTimersByTime(ESPERA_HORARIOS_MS - 1);
        await fixture.whenStable();
        expect(horarios()).toHaveLength(0);

        await esperar();
        const [peticion, ...resto] = horarios();
        expect(resto).toHaveLength(0);
        expect(peticion.request.params.get('fecha')).toBe('2027-03-20');
        expect(peticion.request.params.get('duracion')).toBe('120');
      });

      it('varias pulsaciones seguidas hacen una sola petición, con el último valor', async () => {
        await cargar('2027-03');
        dia('2027-03-20').click();
        await rellenarSinFecha();
        for (const duracion of ['3 h', '1 h', '4 h']) {
          await elegirDuracion(duracion);
          vi.advanceTimersByTime(100);
        }
        expect(horarios()).toHaveLength(0);

        await esperar();
        const peticiones = horarios();
        expect(peticiones).toHaveLength(1);
        expect(peticiones[0].request.params.get('duracion')).toBe('240');
      });

      it('una respuesta obsoleta se descarta: la petición vieja se cancela', async () => {
        await cargar('2027-03');
        dia('2027-03-20').click();
        await rellenarSinFecha();
        await esperar();
        const vieja = http.expectOne((r) => r.url === URL_HORARIOS);

        await elegirDuracion('3 h');
        await esperar();
        const nueva = http.expectOne((r) => r.url === URL_HORARIOS);

        expect(vieja.cancelled).toBe(true);
        expect(nueva.request.params.get('duracion')).toBe('180');
        nueva.flush({ fecha: '2027-03-20', duracion: 180, horariosDisponibles: ['09:00'] });
        await fixture.whenStable();
        expect(opciones()).toEqual(['', '09:00']);
      });

      it('mientras carga muestra «Buscando horas…» y el desplegable sigue bloqueado', async () => {
        await cargar('2027-03');
        dia('2027-03-20').click();
        await rellenarSinFecha();
        await esperar();

        expect(ayuda()).toBe(es.contacto.hora.buscando);
        expect(select().matches(':disabled')).toBe(true);
        expect(opciones()).toEqual(['']);
        http.expectOne((r) => r.url === URL_HORARIOS);
      });

      it('con la respuesta se habilita y agrupa las horas por franjas', async () => {
        await conHoras(['00:00', '05:50', '06:00', '12:00', '20:00', '23:50']);

        expect(select().matches(':disabled')).toBe(false);
        expect(ayuda()).toBe('6 horas disponibles');
        const grupos = [...select().querySelectorAll('optgroup')];
        expect(grupos.map((g) => g.label)).toEqual([
          es.contacto.hora.franjas.madrugada,
          es.contacto.hora.franjas.manana,
          es.contacto.hora.franjas.tarde,
          es.contacto.hora.franjas.noche,
        ]);
        expect(grupos[0].querySelectorAll('option')).toHaveLength(2);
        expect(opciones()[0]).toBe('');
      });

      it('con una sola hora lo dice en singular', async () => {
        await conHoras(['10:00']);
        expect(ayuda()).toBe(es.contacto.hora.encontradasUna);
      });

      it('elegir una hora muestra el resumen con el fin del mismo día', async () => {
        await conHoras();
        await escribir('hora', '18:30');

        expect(resumen()).toContain('20/03/2027');
        expect(resumen()).toContain('18:30');
        expect(resumen()).toContain('2 h');
        expect(resumen()).toContain('20:30');
        expect(elemento.querySelector('.contacto__resumen')?.getAttribute('role')).toBe('status');
      });

      it('el resumen lleva la fecha de fin si es otro día', async () => {
        await conHoras();
        await escribir('hora', '23:00');

        expect(resumen()).toContain('21/03/2027 a las 01:00');
      });

      it('sin hora elegida no hay resumen y la nota orientativa siempre se ve', async () => {
        await conHoras();
        expect(resumen()).toBeUndefined();
        expect(elemento.querySelector('.contacto__nota')?.textContent).toContain(
          es.contacto.resumen.nota,
        );
      });

      it('conserva la hora elegida si sigue disponible al cambiar la duración', async () => {
        await conHoras();
        await escribir('hora', '18:30');

        await elegirDuracion('3 h');
        await responder(180, ['10:00', '18:30']);

        expect(select().value).toBe('18:30');
        expect(elemento.querySelector('.contacto__aviso')).toBeNull();
        expect(resumen()).toContain('21:30');
      });

      it('vacía la hora si deja de estar disponible y lo avisa', async () => {
        await conHoras();
        await escribir('hora', '18:30');

        await elegirDuracion('4 h');
        await responder(240, ['10:00']);

        expect(select().value).toBe('');
        expect(formulario().controls.hora.value).toBe('');
        const aviso = elemento.querySelector('.contacto__aviso[role="status"]');
        expect(aviso?.textContent).toContain(es.contacto.hora.descartada);
        expect(resumen()).toBeUndefined();

        await escribir('hora', '10:00');
        expect(elemento.querySelector('.contacto__aviso')).toBeNull();
      });

      it('al cambiar la fecha se vuelven a pedir las horas y se descarta la que no sirve', async () => {
        await conHoras();
        await escribir('hora', '18:30');

        dia('2027-03-21').click();
        await responder(120, ['10:00'], '2027-03-21');

        expect(select().value).toBe('');
        expect(elemento.querySelector('.contacto__aviso')?.textContent).toContain(
          es.contacto.hora.descartada,
        );
      });

      it('sin elegir hora no se puede enviar y se enfoca el desplegable', async () => {
        await conHoras();
        await escribir('nombre', 'Ana');
        await enviar();

        expect(abrir).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(select());
        expect(textoError('hora')).toContain(es.contacto.errores.requerido);
      });

      it('envía el mensaje con hora, duración y fin, sin consulta excepcional', async () => {
        await conHoras();
        await escribir('hora', '23:00');
        await enviar();

        expect(abrir).toHaveBeenCalledTimes(1);
        const texto = mensaje();
        expect(texto).toContain('🕐 Hora de inicio: 23:00');
        expect(texto).toContain('⏳ Duración: 2 h');
        expect(texto).toContain('🏁 Finalización: 21/03/2027 01:00');
        expect(texto).not.toContain('Consulta excepcional');
      });

      describe('si no se puede comprobar', () => {
        it('un error de la API pasa a la hora escrita a mano, con aviso', async () => {
          await cargar('2027-03');
          dia('2027-03-20').click();
          await rellenarSinFecha();
          await esperar();
          http
            .expectOne((r) => r.url === URL_HORARIOS)
            .flush('fallo', { status: 503, statusText: 'No disponible' });
          await fixture.whenStable();

          const manual = campo<HTMLInputElement>('hora');
          expect(manual.tagName).toBe('INPUT');
          expect(manual.type).toBe('time');
          expect(manual.step).toBe('600');
          expect(ayuda()).toBe(es.contacto.hora.sinComprobar);
        });

        it('una fecha sin datos del mes también pasa a mano, y no se pide a la API', async () => {
          await fallar('2027-03');
          dia('2027-03-20').click();
          await rellenarSinFecha();
          await fallar('2027-03'); // al elegir la fecha se reintenta el mes
          await esperar();

          nadaPedido();
          expect(campo<HTMLInputElement>('hora').type).toBe('time');
        });

        it('exige el formato y, hoy, la antelación de 6 horas', async () => {
          await fallar('2027-03');
          await rellenarSinFecha();
          await escribir('fecha', '2027-03-15');
          await fallar('2027-03'); // al elegir la fecha se reintenta el mes
          await escribir('hora', '17:50');
          await tocar('hora');
          expect(textoError('hora')).toContain(es.contacto.errores.horaPasada);

          await escribir('hora', '18:10');
          expect(formulario().controls.hora.valid).toBe(true);

          await escribir('fecha', '2027-03-16');
          await fallar('2027-03');
          await escribir('hora', '00:10');
          expect(formulario().controls.hora.valid).toBe(true);
        });

        it('el formulario sigue operativo y el mensaje lleva «no se ha podido comprobar»', async () => {
          await fallar('2027-03');
          dia('2027-03-20').click();
          await rellenarSinFecha();
          await fallar('2027-03'); // al elegir la fecha se reintenta el mes
          await escribir('hora', '18:30');
          await enviar();

          expect(abrir).toHaveBeenCalledTimes(1);
          expect(mensaje()).toContain('⚠️ Consulta excepcional: no se ha podido comprobar');
          expect(mensaje()).toContain('🏁 Finalización: 20/03/2027 20:30');
        });
      });

      describe('sin horas para la duración', () => {
        beforeEach(async () => {
          await cargar('2027-03', { 20: 'parcial' });
          dia('2027-03-20').click();
          await rellenarSinFecha();
          await responder(120, []);
        });

        it('muestra el mensaje y el botón de consulta, y la lista no se puede abrir', () => {
          expect(elemento.querySelector('.contacto__consulta')?.textContent).toContain(
            es.contacto.hora.sinHoras,
          );
          expect(botonConsulta().textContent?.trim()).toBe(es.contacto.consulta.boton);
          expect(select().matches(':disabled')).toBe(true);
          expect(opciones()).toEqual(['']);
          expect(ayuda()).toBe('');
        });

        it('la consulta abre WhatsApp con «sin horarios disponibles» y sin hora', async () => {
          botonConsulta().click();
          await fixture.whenStable();

          expect(abrir).toHaveBeenCalledTimes(1);
          expect(mensaje()).toContain('⚠️ Consulta excepcional: sin horarios disponibles');
          expect(mensaje()).toContain('🕐 Hora de inicio: Por determinar');
          expect(mensaje()).toContain('⏳ Duración: 2 h');
          expect(mensaje()).not.toContain('Finalización');
        });

        it('exige nombre, tipo, fecha y localidad válidos y enfoca el primero que falla', async () => {
          await escribir('nombre', '');
          botonConsulta().click();
          await fixture.whenStable();

          expect(abrir).not.toHaveBeenCalled();
          expect(document.activeElement).toBe(campo('nombre'));
          expect(textoError('nombre')).toContain(es.contacto.errores.requerido);
        });

        it('no exige hora ni observaciones', async () => {
          expect(formulario().controls.hora.invalid).toBe(true);
          botonConsulta().click();
          await fixture.whenStable();
          expect(abrir).toHaveBeenCalledTimes(1);
        });
      });

      describe('más de 24 horas', () => {
        beforeEach(async () => {
          await cargar('2027-03');
          dia('2027-03-20').click();
          await rellenarSinFecha();
          await elegirDuracion('Más de 24 horas');
        });

        it('da error de duración máxima y ofrece la consulta por WhatsApp', async () => {
          await tocar('duracion');
          expect(textoError('duracion')).toContain(es.contacto.errores.duracionExcesiva);
          expect(elemento.querySelector('.contacto__consulta')?.textContent).toContain(
            es.contacto.duracion.masDe24,
          );
          expect(botonConsulta()).toBeDefined();
          await esperar();
          nadaPedido();
        });

        it('la consulta envía «más de 24 horas» sin duración', async () => {
          botonConsulta().click();
          await fixture.whenStable();

          expect(abrir).toHaveBeenCalledTimes(1);
          expect(mensaje()).toContain('⚠️ Consulta excepcional: más de 24 horas');
          expect(mensaje()).toContain('⏳ Duración: Por determinar');
        });

        it('el botón de enviar sigue sin enviar nada', async () => {
          await enviar();
          expect(abrir).not.toHaveBeenCalled();
        });

        it('con 24 h justas ya no hay aviso', async () => {
          await elegirDuracion('24 h');
          expect(elemento.querySelector('.contacto__consulta')).toBeNull();
        });
      });

      describe('cancelar y enviar', () => {
        it('cancelar vacía fecha, duración y hora y vuelve a bloquear la hora', async () => {
          await conHoras();
          await escribir('hora', '18:30');

          elemento
            .querySelector<HTMLButtonElement>('.contacto__acciones button[type="button"]')!
            .click();
          await fixture.whenStable();

          expect(formulario().controls.duracion.value).toBeNull();
          expect(select().value).toBe('');
          expect(select().matches(':disabled')).toBe(true);
          expect(resumen()).toBeUndefined();
          expect(ayuda()).toBe(es.contacto.hora.ayuda);
        });

        it('tras enviar también queda todo vacío', async () => {
          await conHoras();
          await escribir('hora', '18:30');
          await enviar();

          expect(abrir).toHaveBeenCalledTimes(1);
          expect(formulario().controls.duracion.value).toBeNull();
          expect(select().value).toBe('');
          expect(resumen()).toBeUndefined();
        });
      });
    });
  });
});
