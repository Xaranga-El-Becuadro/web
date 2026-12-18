import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CargadorMock, ConfigDisponibilidad, DisponibilidadMes } from '../disponibilidad.model';
import {
  CARGADOR_MOCK_DISPONIBILIDAD,
  CONFIG_DISPONIBILIDAD,
  Disponibilidad,
  ESPERA_MAXIMA_MS,
  mesDeFecha,
  sumarMeses,
} from './disponibilidad';
import { generarDisponibilidadMock } from './disponibilidad.mock';

const URL = 'https://api.ejemplo.test/disponibilidad';
const CONFIG: ConfigDisponibilidad = { url: URL, urlHorarios: null, mesesFuturos: 12 };

function respuesta(mes: string, estado = 'disponible', dias = 31): DisponibilidadMes {
  return {
    mes,
    dias: Array.from({ length: dias }, (_, i) => ({
      fecha: `${mes}-${String(i + 1).padStart(2, '0')}`,
      estado,
    })) as DisponibilidadMes['dias'],
  };
}

function preparar(config: ConfigDisponibilidad = CONFIG, mock: CargadorMock | null = null) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: CONFIG_DISPONIBILIDAD, useValue: config },
      { provide: CARGADOR_MOCK_DISPONIBILIDAD, useValue: mock },
    ],
  });
  return {
    servicio: TestBed.inject(Disponibilidad),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('Disponibilidad', () => {
  beforeEach(() => {
    // 15 de marzo de 2027: la ventana va de 2027-03 a 2028-03.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 2, 15, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('no hace ninguna petición hasta que alguien la pide', () => {
    const { http } = preparar();
    http.expectNone(() => true);
    http.verify();
  });

  it('pide el mes con el parámetro mes y lo guarda al llegar', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-03');
    expect(servicio.meses().get('2027-03')).toEqual({ tipo: 'cargando' });

    const peticion = http.expectOne((r) => r.url === URL);
    expect(peticion.request.method).toBe('GET');
    expect(peticion.request.params.get('mes')).toBe('2027-03');
    peticion.flush({
      mes: '2027-03',
      dias: [
        { fecha: '2027-03-10', estado: 'parcial' },
        { fecha: '2027-03-11', estado: 'ocupado' },
      ],
    });

    expect(servicio.meses().get('2027-03')?.tipo).toBe('listo');
    expect(servicio.estadoDeFecha('2027-03-10')).toBe('parcial');
    expect(servicio.estadoDeFecha('2027-03-11')).toBe('ocupado');
    http.verify();
  });

  it('una fecha que la respuesta no trae, o de un mes sin cargar, es desconocida', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-03');
    http.expectOne((r) => r.url === URL).flush(respuesta('2027-03', 'disponible', 10));
    expect(servicio.estadoDeFecha('2027-03-20')).toBe('desconocido');
    expect(servicio.estadoDeFecha('2027-04-01')).toBe('desconocido');
  });

  it('mientras carga, la fecha es desconocida', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-03');
    expect(servicio.estadoDeFecha('2027-03-10')).toBe('desconocido');
    http.expectOne((r) => r.url === URL);
  });

  it('dos solicitudes simultáneas del mismo mes hacen una sola petición', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-04');
    servicio.cargar('2027-04');
    http.expectOne((r) => r.url === URL).flush(respuesta('2027-04', 'disponible', 30));
    http.verify();
  });

  it('un mes ya cargado no se vuelve a pedir', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-04');
    http.expectOne((r) => r.url === URL).flush(respuesta('2027-04', 'disponible', 30));
    servicio.cargar('2027-04');
    http.verify();
  });

  it('navegación rápida: un mes abandonado no pisa al visible', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-04');
    servicio.cargar('2027-05');
    const abril = http.expectOne((r) => r.params.get('mes') === '2027-04');
    const mayo = http.expectOne((r) => r.params.get('mes') === '2027-05');

    mayo.flush(respuesta('2027-05', 'parcial', 31));
    abril.flush(respuesta('2027-04', 'ocupado', 30));

    expect(servicio.estadoDeFecha('2027-05-10')).toBe('parcial');
    expect(servicio.estadoDeFecha('2027-04-10')).toBe('ocupado');
  });

  it('un error deja el mes en error, sin días disponibles, y se puede reintentar', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-04');
    http
      .expectOne((r) => r.url === URL)
      .flush('fallo', { status: 503, statusText: 'No disponible' });

    expect(servicio.meses().get('2027-04')).toEqual({ tipo: 'error' });
    expect(servicio.estadoDeFecha('2027-04-10')).toBe('desconocido');

    servicio.cargar('2027-04');
    expect(servicio.meses().get('2027-04')).toEqual({ tipo: 'cargando' });
    http.expectOne((r) => r.url === URL).flush(respuesta('2027-04', 'parcial', 30));
    expect(servicio.estadoDeFecha('2027-04-10')).toBe('parcial');
  });

  it('un error de red cuenta como error', () => {
    const { servicio, http } = preparar();
    servicio.cargar('2027-04');
    http.expectOne((r) => r.url === URL).error(new ProgressEvent('error'));
    expect(servicio.meses().get('2027-04')).toEqual({ tipo: 'error' });
  });

  describe('respuesta malformada', () => {
    const casos: [string, unknown][] = [
      ['null', null],
      ['texto', 'hola'],
      ['lista', []],
      ['sin dias', { mes: '2027-04' }],
      ['dias vacío', { mes: '2027-04', dias: [] }],
      ['dias que no es lista', { mes: '2027-04', dias: 'x' }],
      ['mes de otra consulta', respuesta('2027-05', 'disponible', 31)],
      ['sin mes', { dias: [{ fecha: '2027-04-01', estado: 'disponible' }] }],
      ['estado desconocido', { mes: '2027-04', dias: [{ fecha: '2027-04-01', estado: 'libre' }] }],
      [
        'estado que la API no envía',
        { mes: '2027-04', dias: [{ fecha: '2027-04-01', estado: 'pasado' }] },
      ],
      [
        'fecha de otro mes',
        { mes: '2027-04', dias: [{ fecha: '2027-05-01', estado: 'disponible' }] },
      ],
      [
        'fecha mal formada',
        { mes: '2027-04', dias: [{ fecha: '1/4/2027', estado: 'disponible' }] },
      ],
      [
        'fecha repetida',
        {
          mes: '2027-04',
          dias: [
            { fecha: '2027-04-01', estado: 'ocupado' },
            { fecha: '2027-04-01', estado: 'disponible' },
          ],
        },
      ],
      ['día nulo', { mes: '2027-04', dias: [null] }],
    ];

    for (const [nombre, cuerpo] of casos) {
      it(`${nombre}: error y ningún día disponible`, () => {
        const { servicio, http } = preparar();
        servicio.cargar('2027-04');
        http.expectOne((r) => r.url === URL).flush(cuerpo as never);
        expect(servicio.meses().get('2027-04')).toEqual({ tipo: 'error' });
        expect(servicio.estadoDeFecha('2027-04-01')).toBe('desconocido');
      });
    }

    it('ignora campos de más sin guardarlos', () => {
      const { servicio, http } = preparar();
      servicio.cargar('2027-04');
      http
        .expectOne((r) => r.url === URL)
        .flush({
          mes: '2027-04',
          extra: 1,
          dias: [{ fecha: '2027-04-01', estado: 'ocupado', titulo: 'no se guarda' }],
        });
      const estado = servicio.meses().get('2027-04');
      expect(estado?.tipo).toBe('listo');
      expect(JSON.stringify(estado?.tipo === 'listo' ? [...estado.dias] : null)).not.toContain(
        'no se guarda',
      );
    });
  });

  describe('ventana de meses', () => {
    it('no pide meses pasados, ni más allá de 12 meses, ni mal formados', () => {
      const { servicio, http } = preparar();
      for (const mes of [
        '2027-02',
        '2026-12',
        '2028-04',
        '2030-01',
        '2027-13',
        '2027-3',
        'abril',
        '',
      ]) {
        servicio.cargar(mes);
      }
      http.expectNone(() => true);
      expect(servicio.meses().size).toBe(0);
    });

    it('el mes actual y el mes +12 sí se piden', () => {
      const { servicio, http } = preparar();
      servicio.cargar('2027-03');
      servicio.cargar('2028-03');
      expect(http.match((r) => r.url === URL).length).toBe(2);
    });

    it('mesEnVentana respeta los meses futuros configurados', () => {
      const { servicio } = preparar({ url: URL, urlHorarios: null, mesesFuturos: 2 });
      expect(servicio.mesEnVentana('2027-05')).toBe(true);
      expect(servicio.mesEnVentana('2027-06')).toBe(false);
    });
  });

  describe('límite de espera', () => {
    it('sin respuesta en 8 s la petición cuenta como error', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2027, 2, 15, 12));
      const { servicio, http } = preparar();
      servicio.cargar('2027-04');
      http.expectOne((r) => r.url === URL);

      vi.advanceTimersByTime(ESPERA_MAXIMA_MS - 1);
      expect(servicio.meses().get('2027-04')?.tipo).toBe('cargando');
      vi.advanceTimersByTime(1);
      expect(servicio.meses().get('2027-04')).toEqual({ tipo: 'error' });
    });
  });

  describe('datos de prueba', () => {
    it('sin URL usa el cargador del mock y no hace peticiones', async () => {
      const cargador = vi.fn(async () => ({ generarDisponibilidadMock }));
      const { servicio, http } = preparar(
        { url: null, urlHorarios: null, mesesFuturos: 12 },
        cargador,
      );
      servicio.cargar('2027-04');
      await vi.waitFor(() => expect(servicio.meses().get('2027-04')?.tipo).toBe('listo'));
      expect(cargador).toHaveBeenCalledTimes(1);
      expect(servicio.estadoDeFecha('2027-04-07')).toBe('ocupado');
      http.expectNone(() => true);
    });

    it('sin URL ni cargador el mes queda en error', async () => {
      const { servicio } = preparar({ url: null, urlHorarios: null, mesesFuturos: 12 }, null);
      servicio.cargar('2027-04');
      await vi.waitFor(() => expect(servicio.meses().get('2027-04')).toEqual({ tipo: 'error' }));
    });
  });
});

describe('generarDisponibilidadMock', () => {
  it('es determinista', () => {
    expect(generarDisponibilidadMock('2027-04')).toEqual(generarDisponibilidadMock('2027-04'));
  });

  it('trae un día por cada día del mes, incluido febrero bisiesto', () => {
    expect(generarDisponibilidadMock('2027-02').dias).toHaveLength(28);
    expect(generarDisponibilidadMock('2028-02').dias).toHaveLength(29);
    expect(generarDisponibilidadMock('2027-04').dias).toHaveLength(30);
    expect(generarDisponibilidadMock('2027-05').dias).toHaveLength(31);
  });

  it('mezcla los tres estados y el mes coincide con el pedido', () => {
    const { mes, dias } = generarDisponibilidadMock('2027-05');
    expect(mes).toBe('2027-05');
    expect(new Set(dias.map((d) => d.estado))).toEqual(
      new Set(['disponible', 'parcial', 'ocupado']),
    );
    expect(dias[0].fecha).toBe('2027-05-01');
  });
});

describe('mesDeFecha y sumarMeses', () => {
  it('mesDeFecha recorta el día', () => {
    expect(mesDeFecha('2027-03-15')).toBe('2027-03');
  });

  it('sumarMeses cruza el año en los dos sentidos', () => {
    expect(sumarMeses('2027-12', 1)).toBe('2028-01');
    expect(sumarMeses('2027-01', -1)).toBe('2026-12');
    expect(sumarMeses('2027-03', 12)).toBe('2028-03');
  });
});
