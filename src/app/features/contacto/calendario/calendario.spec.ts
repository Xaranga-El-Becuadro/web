import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import ca from '../../../../../public/i18n/ca.json';
import es from '../../../../../public/i18n/es.json';
import { EstadoDisponibilidad } from '../disponibilidad.model';
import { CARGADOR_MOCK_DISPONIBILIDAD, CONFIG_DISPONIBILIDAD } from '../servicios/disponibilidad';
import { Calendario } from './calendario';
import { diasEnMes } from './calendario.utilidades';

const URL = 'https://api.ejemplo.test/disponibilidad';

/** Respuesta de un mes: todos `disponible`, salvo los días que se indican. */
function mes(
  nombre: string,
  excepciones: Record<number, EstadoDisponibilidad> = {},
): { mes: string; dias: { fecha: string; estado: EstadoDisponibilidad }[] } {
  return {
    mes: nombre,
    dias: Array.from({ length: diasEnMes(nombre) }, (_, i) => ({
      fecha: `${nombre}-${String(i + 1).padStart(2, '0')}`,
      estado: excepciones[i + 1] ?? 'disponible',
    })),
  };
}

describe('Calendario', () => {
  let fixture: ComponentFixture<Calendario>;
  let elemento: HTMLElement;
  let http: HttpTestingController;
  let traductor: TranslateService;
  let elegidas: string[];

  const dia = (fecha: string) =>
    elemento.querySelector<HTMLButtonElement>(`[data-fecha="${fecha}"]`)!;
  const botones = () => [...elemento.querySelectorAll<HTMLButtonElement>('[data-fecha]')];
  const celda = (fecha: string) => dia(fecha).closest('[role="gridcell"]')!;
  const cabecera = () => elemento.querySelector('.calendario__mes')!.textContent!.trim();
  const mensaje = () =>
    elemento.querySelector('.calendario__mensaje')!.textContent!.replace(/\s+/g, ' ').trim();
  const navegar = (paso: 'anterior' | 'siguiente') =>
    elemento.querySelector<HTMLButtonElement>(`[aria-label="${es.contacto.calendario[paso]}"]`)!;
  const estable = () => fixture.whenStable();

  const pedir = (nombre: string) => http.expectOne((r) => r.params.get('mes') === nombre);
  const cargar = async (nombre: string, excepciones: Record<number, EstadoDisponibilidad> = {}) => {
    pedir(nombre).flush(mes(nombre, excepciones));
    await estable();
  };

  const teclear = async (fecha: string, key: string) => {
    const evento = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    dia(fecha).dispatchEvent(evento);
    await estable();
    return evento;
  };

  const montar = async (seleccionada = '') => {
    await TestBed.configureTestingModule({
      imports: [Calendario],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] }),
        { provide: CONFIG_DISPONIBILIDAD, useValue: { url: URL, mesesFuturos: 12 } },
        { provide: CARGADOR_MOCK_DISPONIBILIDAD, useValue: null },
      ],
    }).compileComponents();
    traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Calendario);
    elegidas = [];
    fixture.componentInstance.elegida.subscribe((fecha) => elegidas.push(fecha));
    if (seleccionada) {
      fixture.componentRef.setInput('seleccionada', seleccionada);
    }
    elemento = fixture.nativeElement as HTMLElement;
    document.body.appendChild(elemento);
    await estable();
  };

  beforeEach(() => {
    // Lunes 15 de marzo de 2027: la ventana va de 2027-03 a 2028-03.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 2, 15, 12));
  });

  afterEach(() => {
    elemento?.remove();
    vi.useRealTimers();
  });

  describe('cuadrícula', () => {
    beforeEach(() => montar());

    it('pide el mes actual al abrirse y pinta su nombre y año', () => {
      pedir('2027-03');
      expect(cabecera()).toBe('Marzo 2027');
    });

    it('la semana empieza en lunes', () => {
      pedir('2027-03');
      const cabeceras = [...elemento.querySelectorAll('[role="columnheader"]')].map(
        (c) => c.querySelector('[aria-hidden="true"]')!.textContent,
      );
      expect(cabeceras).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D']);
      // El 1 de marzo de 2027 es lunes: es la primera celda con día.
      const primeraFila = elemento.querySelectorAll('[role="row"]')[1];
      expect(primeraFila.querySelector('[data-fecha]')!.getAttribute('data-fecha')).toBe(
        '2027-03-01',
      );
    });

    it('son siempre 6 semanas más la fila de cabecera', () => {
      pedir('2027-03');
      expect(elemento.querySelectorAll('[role="row"]')).toHaveLength(7);
    });

    it('pinta un botón por cada día del mes y celdas vacías ocultas para el resto', () => {
      pedir('2027-03');
      expect(botones()).toHaveLength(31);
      const vacias = elemento.querySelectorAll('.calendario__celda--vacia');
      expect(vacias).toHaveLength(42 - 31);
      expect([...vacias].every((c) => c.getAttribute('aria-hidden') === 'true')).toBe(true);
    });

    it('la cuadrícula es un grid con nombre accesible', () => {
      pedir('2027-03');
      const grid = elemento.querySelector('[role="grid"]')!;
      expect(grid.getAttribute('aria-label')).toBe('Calendario de disponibilidad, Marzo 2027');
    });

    it('lleva siempre el aviso de disponibilidad orientativa', async () => {
      expect(elemento.textContent).toContain(es.contacto.calendario.aviso);
      await cargar('2027-03');
      expect(elemento.textContent).toContain(es.contacto.calendario.aviso);
    });

    it('la leyenda explica los seis estados con su texto', () => {
      pedir('2027-03');
      const items = [...elemento.querySelectorAll('.calendario__leyenda-item')].map((i) =>
        i.lastChild!.textContent!.trim(),
      );
      expect(items).toEqual([
        es.contacto.calendario.estados.disponible,
        es.contacto.calendario.estados.parcial,
        es.contacto.calendario.estados.ocupado,
        es.contacto.calendario.estados.seleccionado,
        es.contacto.calendario.estados.pasado,
        es.contacto.calendario.estados.desconocido,
      ]);
    });
  });

  describe('estados', () => {
    beforeEach(async () => {
      await montar();
      await cargar('2027-03', { 17: 'parcial', 18: 'ocupado' });
    });

    it('pinta disponible, parcial y ocupado, cada uno con su icono', () => {
      for (const [fecha, estado] of [
        ['2027-03-16', 'disponible'],
        ['2027-03-17', 'parcial'],
        ['2027-03-18', 'ocupado'],
      ]) {
        expect(dia(fecha).classList).toContain(`calendario__dia--${estado}`);
        expect(dia(fecha).querySelector('svg')).not.toBeNull();
      }
      expect(dia('2027-03-17').querySelector('circle')).not.toBeNull();
      expect(dia('2027-03-18').querySelector('path')!.getAttribute('d')).toContain('M6 6');
    });

    it('los días anteriores a hoy son pasado, tachados y no elegibles', () => {
      for (const fecha of ['2027-03-01', '2027-03-14']) {
        expect(dia(fecha).classList).toContain('calendario__dia--pasado');
        expect(dia(fecha).getAttribute('aria-disabled')).toBe('true');
      }
      expect(dia('2027-03-15').classList).not.toContain('calendario__dia--pasado');
    });

    it('el día actual se distingue y lo dice su nombre accesible', () => {
      expect(dia('2027-03-15').classList).toContain('calendario__dia--hoy');
      expect(dia('2027-03-15').getAttribute('aria-label')).toBe(
        '15 de marzo de 2027, hoy, Disponible',
      );
      expect(dia('2027-03-16').classList).not.toContain('calendario__dia--hoy');
    });

    it('un día ocupado no es elegible: no emite, aria-disabled y sigue siendo enfocable', () => {
      const ocupado = dia('2027-03-18');
      expect(ocupado.getAttribute('aria-disabled')).toBe('true');
      expect(ocupado.disabled).toBe(false);
      ocupado.click();
      expect(elegidas).toEqual([]);
      ocupado.focus();
      expect(document.activeElement).toBe(ocupado);
    });

    it('un día pasado no emite', () => {
      dia('2027-03-10').click();
      expect(elegidas).toEqual([]);
    });

    it('disponible y parcial se eligen y emiten su fecha', () => {
      dia('2027-03-16').click();
      dia('2027-03-17').click();
      expect(elegidas).toEqual(['2027-03-16', '2027-03-17']);
    });

    it('el día elegido se marca con aria-selected y su nombre lo indica', async () => {
      fixture.componentRef.setInput('seleccionada', '2027-03-20');
      await estable();
      expect(celda('2027-03-20').getAttribute('aria-selected')).toBe('true');
      expect(dia('2027-03-20').classList).toContain('calendario__dia--seleccionado');
      expect(dia('2027-03-20').getAttribute('aria-label')).toBe(
        '20 de marzo de 2027, Seleccionado',
      );
      expect(celda('2027-03-21').hasAttribute('aria-selected')).toBe(false);
    });

    it('la línea aria-live explica la fecha elegida', async () => {
      fixture.componentRef.setInput('seleccionada', '2027-03-17');
      await estable();
      expect(mensaje()).toBe(
        '17 de marzo de 2027: disponibilidad parcial, se confirmará por WhatsApp.',
      );
      fixture.componentRef.setInput('seleccionada', '2027-03-16');
      await estable();
      expect(mensaje()).toBe('16 de marzo de 2027: disponible.');
    });

    it('la línea explicativa es aria-live polite', () => {
      expect(elemento.querySelector('.calendario__mensaje')!.getAttribute('aria-live')).toBe(
        'polite',
      );
    });
  });

  describe('carga y error', () => {
    beforeEach(() => montar());

    it('mientras carga ningún día es disponible: todos son desconocidos y se indica la carga', async () => {
      await estable();
      expect(mensaje()).toBe(es.contacto.calendario.cargando);
      expect(elemento.querySelector('[role="grid"]')!.getAttribute('aria-busy')).toBe('true');
      expect(elemento.querySelectorAll('[data-fecha].calendario__dia--disponible')).toHaveLength(0);
      expect(dia('2027-03-20').classList).toContain('calendario__dia--desconocido');
      pedir('2027-03');
    });

    it('un día desconocido sí se puede elegir', async () => {
      pedir('2027-03');
      dia('2027-03-20').click();
      expect(elegidas).toEqual(['2027-03-20']);
    });

    it('si Google falla no hay ningún día disponible y se avisa con un botón de reintento', async () => {
      pedir('2027-03').flush('fallo', { status: 503, statusText: 'No disponible' });
      await estable();
      expect(mensaje()).toBe(es.contacto.calendario.error);
      expect(elemento.querySelectorAll('[data-fecha].calendario__dia--disponible')).toHaveLength(0);
      expect(elemento.querySelectorAll('[data-fecha].calendario__dia--parcial')).toHaveLength(0);
      expect(dia('2027-03-20').classList).toContain('calendario__dia--desconocido');
      expect(elemento.querySelector('.calendario__reintentar')).not.toBeNull();
    });

    it('una respuesta malformada se trata como error', async () => {
      pedir('2027-03').flush({ mes: '2027-03', dias: [{ fecha: '2027-03-20', estado: 'libre' }] });
      await estable();
      expect(elemento.querySelectorAll('[data-fecha].calendario__dia--disponible')).toHaveLength(0);
      expect(elemento.querySelector('.calendario__reintentar')).not.toBeNull();
    });

    it('Reintentar vuelve a pedir el mes y recupera el calendario', async () => {
      pedir('2027-03').flush('fallo', { status: 500, statusText: 'Error' });
      await estable();
      elemento.querySelector<HTMLButtonElement>('.calendario__reintentar')!.click();
      await estable();
      expect(mensaje()).toBe(es.contacto.calendario.cargando);
      await cargar('2027-03', { 20: 'ocupado' });
      expect(dia('2027-03-20').classList).toContain('calendario__dia--ocupado');
      expect(elemento.querySelector('.calendario__reintentar')).toBeNull();
    });
  });

  describe('navegación entre meses', () => {
    beforeEach(async () => {
      await montar();
      await cargar('2027-03');
    });

    it('en el mes actual no se puede retroceder', () => {
      expect(navegar('anterior').getAttribute('aria-disabled')).toBe('true');
      expect(navegar('siguiente').hasAttribute('aria-disabled')).toBe(false);
      navegar('anterior').click();
      expect(cabecera()).toBe('Marzo 2027');
    });

    it('siguiente muestra el mes y lo pide; anterior vuelve sin repetir la petición', async () => {
      navegar('siguiente').click();
      await estable();
      expect(cabecera()).toBe('Abril 2027');
      await cargar('2027-04', { 10: 'ocupado' });
      expect(dia('2027-04-10').classList).toContain('calendario__dia--ocupado');
      expect(botones()).toHaveLength(30);

      navegar('anterior').click();
      await estable();
      expect(cabecera()).toBe('Marzo 2027');
      http.expectNone(() => true);
    });

    it('anuncia el cambio de mes en la región aria-live', async () => {
      navegar('siguiente').click();
      await estable();
      await cargar('2027-04');
      expect(mensaje()).toBe('Mostrando Abril 2027');
    });

    it('los días de un mes futuro no son pasados', async () => {
      navegar('siguiente').click();
      await estable();
      await cargar('2027-04');
      expect(elemento.querySelectorAll('[data-fecha].calendario__dia--pasado')).toHaveLength(0);
    });

    it('cambia de año de diciembre a enero y llega hasta 12 meses después', async () => {
      for (let i = 0; i < 9; i++) {
        navegar('siguiente').click();
        await estable();
      }
      expect(cabecera()).toBe('Diciembre 2027');
      navegar('siguiente').click();
      await estable();
      expect(cabecera()).toBe('Enero 2028');
      expect(botones()).toHaveLength(31);

      for (let i = 0; i < 2; i++) {
        navegar('siguiente').click();
        await estable();
      }
      expect(cabecera()).toBe('Marzo 2028');
      expect(navegar('siguiente').getAttribute('aria-disabled')).toBe('true');
      navegar('siguiente').click();
      await estable();
      expect(cabecera()).toBe('Marzo 2028');
      http.match(() => true);
    });

    it('febrero de 2028 tiene 29 días', async () => {
      http.match(() => true);
      fixture.componentRef.setInput('seleccionada', '2028-02-10');
      await estable();
      expect(cabecera()).toBe('Febrero 2028');
      expect(botones()).toHaveLength(29);
    });

    it('navegar rápido entre meses no pisa el visible con una respuesta tardía', async () => {
      navegar('siguiente').click();
      await estable();
      navegar('siguiente').click();
      await estable();
      const abril = pedir('2027-04');
      const mayo = pedir('2027-05');
      mayo.flush(mes('2027-05', { 11: 'ocupado' }));
      abril.flush(mes('2027-04', { 11: 'parcial' }));
      await estable();
      expect(cabecera()).toBe('Mayo 2027');
      expect(dia('2027-05-11').classList).toContain('calendario__dia--ocupado');
    });
  });

  describe('fecha elegida desde fuera', () => {
    it('una fecha de otro mes cambia el mes visible y lo pide', async () => {
      await montar('2027-06-12');
      expect(cabecera()).toBe('Junio 2027');
      await cargar('2027-06', { 12: 'parcial' });
      expect(celda('2027-06-12').getAttribute('aria-selected')).toBe('true');
    });

    it('una fecha pasada, inexistente o fuera de la ventana se ignora', async () => {
      await montar();
      pedir('2027-03');
      for (const fecha of ['2027-02-10', '2027-02-30', '2028-04-01', 'mañana']) {
        fixture.componentRef.setInput('seleccionada', fecha);
        await estable();
        expect(cabecera()).toBe('Marzo 2027');
      }
      http.expectNone(() => true);
    });

    it('al vaciar la selección desaparece la marca', async () => {
      await montar('2027-03-20');
      await cargar('2027-03');
      expect(celda('2027-03-20').getAttribute('aria-selected')).toBe('true');
      fixture.componentRef.setInput('seleccionada', '');
      await estable();
      expect(elemento.querySelectorAll('[aria-selected]')).toHaveLength(0);
      expect(mensaje()).toBe('');
    });
  });

  describe('teclado', () => {
    beforeEach(async () => {
      await montar();
      await cargar('2027-03', { 18: 'ocupado' });
    });

    it('solo una celda entra en el orden de tabulación: el día actual', () => {
      const tabulables = botones().filter((b) => b.getAttribute('tabindex') === '0');
      expect(tabulables).toHaveLength(1);
      expect(tabulables[0].getAttribute('data-fecha')).toBe('2027-03-15');
    });

    it('las flechas mueven el foco un día o una semana', async () => {
      dia('2027-03-15').focus();
      await teclear('2027-03-15', 'ArrowRight');
      expect(document.activeElement).toBe(dia('2027-03-16'));
      expect(dia('2027-03-16').getAttribute('tabindex')).toBe('0');
      expect(dia('2027-03-15').getAttribute('tabindex')).toBe('-1');

      await teclear('2027-03-16', 'ArrowDown');
      expect(document.activeElement).toBe(dia('2027-03-23'));
      await teclear('2027-03-23', 'ArrowLeft');
      expect(document.activeElement).toBe(dia('2027-03-22'));
      await teclear('2027-03-22', 'ArrowUp');
      expect(document.activeElement).toBe(dia('2027-03-15'));
    });

    it('Inicio y Fin llevan al lunes y al domingo de la semana', async () => {
      dia('2027-03-17').focus();
      await teclear('2027-03-17', 'Home');
      expect(document.activeElement).toBe(dia('2027-03-15'));
      await teclear('2027-03-15', 'End');
      expect(document.activeElement).toBe(dia('2027-03-21'));
    });

    it('la navegación por teclado pasa por días ocupados y pasados, que siguen enfocables', async () => {
      dia('2027-03-17').focus();
      await teclear('2027-03-17', 'ArrowRight');
      expect(document.activeElement).toBe(dia('2027-03-18'));
      await teclear('2027-03-18', 'ArrowUp');
      await teclear('2027-03-11', 'ArrowLeft');
      expect(document.activeElement).toBe(dia('2027-03-10'));
    });

    it('las teclas de navegación no hacen scroll de la página', async () => {
      const evento = await teclear('2027-03-15', 'ArrowDown');
      expect(evento.defaultPrevented).toBe(true);
    });

    it('Enter, Espacio y otras teclas no se interceptan (el botón nativo hace clic)', async () => {
      for (const tecla of ['Enter', ' ', 'Tab', 'a']) {
        const evento = await teclear('2027-03-15', tecla);
        expect(evento.defaultPrevented).toBe(false);
      }
      expect(elegidas).toEqual([]);
    });

    it('con Ctrl, Alt o Meta no navega', async () => {
      const evento = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      dia('2027-03-15').dispatchEvent(evento);
      await estable();
      expect(evento.defaultPrevented).toBe(false);
      expect(dia('2027-03-15').getAttribute('tabindex')).toBe('0');
    });

    it('AvPág cambia al mes siguiente, lo pide y lleva el foco al mismo día', async () => {
      dia('2027-03-15').focus();
      await teclear('2027-03-15', 'PageDown');
      expect(cabecera()).toBe('Abril 2027');
      await cargar('2027-04');
      expect(document.activeElement).toBe(dia('2027-04-15'));
      expect(mensaje()).toBe('Mostrando Abril 2027');
    });

    it('RePág vuelve al mes anterior sin salir de la ventana', async () => {
      dia('2027-03-15').focus();
      await teclear('2027-03-15', 'PageDown');
      await cargar('2027-04');
      await teclear('2027-04-15', 'PageUp');
      expect(cabecera()).toBe('Marzo 2027');
      expect(document.activeElement).toBe(dia('2027-03-15'));

      // En el mes actual no hay mes anterior: el foco se queda dentro de marzo.
      await teclear('2027-03-15', 'PageUp');
      expect(cabecera()).toBe('Marzo 2027');
    });

    it('la flecha derecha en el último día del mes pasa al siguiente', async () => {
      dia('2027-03-31').focus();
      await teclear('2027-03-31', 'ArrowRight');
      expect(cabecera()).toBe('Abril 2027');
      await cargar('2027-04');
      expect(document.activeElement).toBe(dia('2027-04-01'));
    });
  });

  describe('idiomas', () => {
    beforeEach(async () => {
      await montar();
      await cargar('2027-03', { 17: 'parcial', 18: 'ocupado' });
    });

    it('el nombre accesible de cada día sale en el idioma activo', async () => {
      expect(dia('2027-03-18').getAttribute('aria-label')).toBe('18 de marzo de 2027, Ocupado');
      expect(dia('2027-03-17').getAttribute('aria-label')).toBe(
        '17 de marzo de 2027, Parcialmente disponible',
      );

      await traductor.use('ca');
      await estable();
      expect(cabecera()).toBe('Març 2027');
      expect(dia('2027-03-18').getAttribute('aria-label')).toBe('18 de març de 2027, Ocupat');
      expect(dia('2027-03-15').getAttribute('aria-label')).toBe(
        '15 de març de 2027, hui, Disponible',
      );
      expect(elemento.textContent).toContain(ca.contacto.calendario.aviso);
    });

    it("«d'abril» y «d'agost» llevan apóstrofo en valenciano", async () => {
      await traductor.use('ca');
      navegarA('abril');
      await estable();
      await cargar('2027-04');
      expect(dia('2027-04-10').getAttribute('aria-label')).toBe("10 d'abril de 2027, Disponible");
    });

    it('los botones de mes y la leyenda se traducen', async () => {
      await traductor.use('ca');
      await estable();
      expect(
        elemento.querySelector(`[aria-label="${ca.contacto.calendario.siguiente}"]`),
      ).not.toBeNull();
      expect(elemento.querySelector('.calendario__leyenda')!.getAttribute('aria-label')).toBe(
        ca.contacto.calendario.leyenda,
      );
      const diasCabecera = [
        ...elemento.querySelectorAll('[role="columnheader"] [aria-hidden="true"]'),
      ].map((c) => c.textContent);
      expect(diasCabecera).toEqual(['Dl', 'Dm', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg']);
    });

    function navegarA(destino: 'abril'): void {
      expect(destino).toBe('abril');
      navegar('siguiente').click();
    }
  });

  describe('hoy y la antelación de 6 horas', () => {
    const montarA = async (
      anio: number,
      mes: number,
      dia: number,
      hora: number,
      minuto: number,
    ) => {
      vi.setSystemTime(new Date(anio, mes - 1, dia, hora, minuto));
      await montar();
      await cargar(`${anio}-${String(mes).padStart(2, '0')}`);
    };

    it('a las 17:50 aún queda el inicio de las 23:50 y hoy no es pasado', async () => {
      await montarA(2027, 3, 15, 17, 50);
      expect(dia('2027-03-15').classList).not.toContain('calendario__dia--pasado');
      expect(dia('2027-03-15').getAttribute('aria-disabled')).not.toBe('true');
    });

    it('a las 17:51 hoy es pasado y no se puede elegir', async () => {
      await montarA(2027, 3, 15, 17, 51);
      expect(dia('2027-03-15').classList).toContain('calendario__dia--pasado');
      expect(dia('2027-03-15').getAttribute('aria-disabled')).toBe('true');
      dia('2027-03-15').click();
      expect(elegidas).toEqual([]);
    });

    it('a las 17:51 mañana sigue siendo elegible y hoy se sigue distinguiendo', async () => {
      await montarA(2027, 3, 15, 17, 51);
      expect(dia('2027-03-16').classList).not.toContain('calendario__dia--pasado');
      dia('2027-03-16').click();
      expect(elegidas).toEqual(['2027-03-16']);
      expect(dia('2027-03-15').classList).toContain('calendario__dia--hoy');
    });

    it('a primera hora del día siguiente, el nuevo hoy es elegible y el anterior es pasado', async () => {
      await montarA(2027, 3, 16, 0, 1);
      expect(dia('2027-03-15').classList).toContain('calendario__dia--pasado');
      expect(dia('2027-03-16').classList).not.toContain('calendario__dia--pasado');
      expect(dia('2027-03-16').classList).toContain('calendario__dia--hoy');
    });

    it('con el calendario abierto, hoy pasa a pasado al cumplirse el minuto', async () => {
      vi.useRealTimers();
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
      await montarA(2027, 3, 15, 17, 50);
      expect(dia('2027-03-15').classList).not.toContain('calendario__dia--pasado');

      vi.setSystemTime(new Date(2027, 2, 15, 17, 51));
      vi.advanceTimersByTime(60_000);
      await estable();

      expect(dia('2027-03-15').classList).toContain('calendario__dia--pasado');
    });
  });
});
