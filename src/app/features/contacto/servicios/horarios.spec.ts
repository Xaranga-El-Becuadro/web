import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CargadorMockHorarios, ConfigDisponibilidad } from '../disponibilidad.model';
import { CONFIG_DISPONIBILIDAD, ESPERA_MAXIMA_MS } from './disponibilidad';
import { CARGADOR_MOCK_HORARIOS, Horarios, ResultadoHorarios } from './horarios';
import { generarHorariosMock } from './horarios.mock';

const URL = 'https://api.ejemplo.test/horarios';
const CONFIG: ConfigDisponibilidad = { url: null, urlHorarios: URL, mesesFuturos: 12 };
const FECHA = '2027-04-10';

function preparar(config: ConfigDisponibilidad = CONFIG, mock: CargadorMockHorarios | null = null) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: CONFIG_DISPONIBILIDAD, useValue: config },
      { provide: CARGADOR_MOCK_HORARIOS, useValue: mock },
    ],
  });
  return { servicio: TestBed.inject(Horarios), http: TestBed.inject(HttpTestingController) };
}

function escuchar(servicio: Horarios, fecha = FECHA, duracion = 30) {
  const emitidos: ResultadoHorarios[] = [];
  const suscripcion = servicio.consultar(fecha, duracion).subscribe((r) => emitidos.push(r));
  return { emitidos, suscripcion };
}

describe('Horarios', () => {
  it('pide fecha y duración como parámetros y emite cargando y luego las horas', () => {
    const { servicio, http } = preparar();
    const { emitidos } = escuchar(servicio);
    expect(emitidos).toEqual([{ estado: 'cargando', horas: [] }]);

    const peticion = http.expectOne((r) => r.url === URL);
    expect(peticion.request.method).toBe('GET');
    expect(peticion.request.params.get('fecha')).toBe(FECHA);
    expect(peticion.request.params.get('duracion')).toBe('30');
    peticion.flush({ fecha: FECHA, duracion: 30, horariosDisponibles: ['10:00', '15:30'] });

    expect(emitidos[1]).toEqual({ estado: 'listo', horas: ['10:00', '15:30'] });
    http.verify();
  });

  it('una lista vacía es una respuesta válida', () => {
    const { servicio, http } = preparar();
    const { emitidos } = escuchar(servicio);
    http
      .expectOne((r) => r.url === URL)
      .flush({
        fecha: FECHA,
        duracion: 30,
        horariosDisponibles: [],
      });
    expect(emitidos[1]).toEqual({ estado: 'listo', horas: [] });
  });

  describe('formas inválidas: error', () => {
    const invalidas: [string, unknown][] = [
      ['fecha distinta', { fecha: '2027-04-11', duracion: 30, horariosDisponibles: ['10:00'] }],
      ['duración distinta', { fecha: FECHA, duracion: 60, horariosDisponibles: ['10:00'] }],
      ['duración como texto', { fecha: FECHA, duracion: '30', horariosDisponibles: ['10:00'] }],
      ['horas repetidas', { fecha: FECHA, duracion: 30, horariosDisponibles: ['10:00', '10:00'] }],
      [
        'horas desordenadas',
        { fecha: FECHA, duracion: 30, horariosDisponibles: ['11:00', '10:00'] },
      ],
      ['no múltiplo de 10', { fecha: FECHA, duracion: 30, horariosDisponibles: ['10:05'] }],
      ['formato incorrecto', { fecha: FECHA, duracion: 30, horariosDisponibles: ['10:0'] }],
      ['hora fuera de rango', { fecha: FECHA, duracion: 30, horariosDisponibles: ['24:00'] }],
      ['hora que no es texto', { fecha: FECHA, duracion: 30, horariosDisponibles: [1000] }],
      ['lista que no es lista', { fecha: FECHA, duracion: 30, horariosDisponibles: '10:00' }],
      ['sin lista', { fecha: FECHA, duracion: 30 }],
      ['campo de más', { fecha: FECHA, duracion: 30, horariosDisponibles: [], extra: 1 }],
      ['no es un objeto', 'texto'],
      ['es una lista', ['10:00']],
      ['es nulo', null],
    ];

    for (const [nombre, cuerpo] of invalidas) {
      it(nombre, () => {
        const { servicio, http } = preparar();
        const { emitidos } = escuchar(servicio);
        http.expectOne((r) => r.url === URL).flush(cuerpo as never);
        expect(emitidos[1]).toEqual({ estado: 'error', horas: [] });
      });
    }
  });

  it('un error HTTP es error', () => {
    const { servicio, http } = preparar();
    const { emitidos } = escuchar(servicio);
    http
      .expectOne((r) => r.url === URL)
      .flush('fallo', { status: 503, statusText: 'Service Unavailable' });
    expect(emitidos[1]).toEqual({ estado: 'error', horas: [] });
  });

  it('un error de red es error', () => {
    const { servicio, http } = preparar();
    const { emitidos } = escuchar(servicio);
    http.expectOne((r) => r.url === URL).error(new ProgressEvent('error'));
    expect(emitidos[1]).toEqual({ estado: 'error', horas: [] });
  });

  it('si la API tarda más de 8 s, es error', () => {
    vi.useFakeTimers();
    try {
      const { servicio, http } = preparar();
      const { emitidos } = escuchar(servicio);
      http.expectOne((r) => r.url === URL);
      vi.advanceTimersByTime(ESPERA_MAXIMA_MS - 1);
      expect(emitidos).toHaveLength(1);
      vi.advanceTimersByTime(1);
      expect(emitidos[1]).toEqual({ estado: 'error', horas: [] });
    } finally {
      vi.useRealTimers();
    }
  });

  it('darse de baja cancela la petición en curso', () => {
    const { servicio, http } = preparar();
    const { suscripcion } = escuchar(servicio);
    const peticion = http.expectOne((r) => r.url === URL);
    suscripcion.unsubscribe();
    expect(peticion.cancelled).toBe(true);
  });

  it('cada consulta hace su propia petición', () => {
    const { servicio, http } = preparar();
    escuchar(servicio, FECHA, 30);
    escuchar(servicio, FECHA, 120);
    const peticiones = http.match((r) => r.url === URL);
    expect(peticiones.map((p) => p.request.params.get('duracion'))).toEqual(['30', '120']);
  });

  describe('datos de prueba', () => {
    it('sin URL usa el cargador del mock', async () => {
      const cargador = vi.fn(async () => ({ generarHorariosMock }));
      const { servicio, http } = preparar({ ...CONFIG, urlHorarios: null }, cargador);
      const { emitidos } = escuchar(servicio, '2027-04-11', 30);
      await vi.waitFor(() => expect(emitidos[1]?.estado).toBe('listo'));
      expect(emitidos[1].horas.length).toBeGreaterThan(0);
      http.expectNone(() => true);
    });

    it('sin URL ni cargador es error', async () => {
      const { servicio } = preparar({ ...CONFIG, urlHorarios: null }, null);
      const { emitidos } = escuchar(servicio);
      await vi.waitFor(() => expect(emitidos[1]).toEqual({ estado: 'error', horas: [] }));
    });

    it('un cargador que falla es error', async () => {
      const { servicio } = preparar({ ...CONFIG, urlHorarios: null }, async () => {
        throw new Error('fallo simulado');
      });
      const { emitidos } = escuchar(servicio);
      await vi.waitFor(() => expect(emitidos[1]).toEqual({ estado: 'error', horas: [] }));
    });
  });
});

describe('generarHorariosMock', () => {
  const AHORA = new Date(2027, 2, 15, 12);

  it('un día libre ofrece las 144 horas', () => {
    const r = generarHorariosMock('2027-04-11', 30, AHORA);
    expect(r.horariosDisponibles).toHaveLength(144);
    expect(r.fecha).toBe('2027-04-11');
    expect(r.duracion).toBe(30);
  });

  it('un día parcial deja un hueco alrededor de 12:00-15:00 con 90 min de separación', () => {
    const horas = generarHorariosMock('2027-04-12', 30, AHORA).horariosDisponibles;
    expect(horas).toContain('10:00');
    expect(horas).not.toContain('10:10');
    expect(horas).toContain('16:30');
    expect(horas).not.toContain('16:20');
  });

  it('una duración de más de 20 h deja un día parcial sin horas', () => {
    expect(generarHorariosMock('2027-04-12', 1440, AHORA).horariosDisponibles).toEqual([]);
    expect(
      generarHorariosMock('2027-04-12', 1200, AHORA).horariosDisponibles.length,
    ).toBeGreaterThan(0);
    expect(
      generarHorariosMock('2027-04-11', 1440, AHORA).horariosDisponibles.length,
    ).toBeGreaterThan(0);
  });

  it('hoy respeta la antelación de 6 h', () => {
    const horas = generarHorariosMock('2027-03-15', 30, AHORA).horariosDisponibles;
    expect(horas[0]).toBe('18:00');
  });

  it('las horas están ordenadas y son únicas', () => {
    const horas = generarHorariosMock('2027-04-12', 60, AHORA).horariosDisponibles;
    expect([...horas].sort()).toEqual([...horas]);
    expect(new Set(horas).size).toBe(horas.length);
  });
});
