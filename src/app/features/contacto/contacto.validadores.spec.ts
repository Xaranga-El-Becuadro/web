import { FormControl } from '@angular/forms';
import {
  ContextoHora,
  duracionValida,
  fechaDesdeHoy,
  fechaDisponible,
  horaDisponible,
  hoyLocal,
  minutosDeDuracion,
  opcionDe,
  textoRequerido,
} from './contacto.validadores';

const control = (valor: unknown) => new FormControl(valor);

describe('textoRequerido', () => {
  const validar = textoRequerido(2, 10);

  it('vacío → requerido', () => {
    expect(validar(control(''))).toEqual({ requerido: true });
  });

  it('solo espacios → soloEspacios', () => {
    expect(validar(control('   '))).toEqual({ soloEspacios: true });
  });

  it('por debajo del mínimo → longitudMinima', () => {
    expect(validar(control('a'))).toEqual({ longitudMinima: { min: 2 } });
  });

  it('el mínimo se mide sobre el valor recortado', () => {
    expect(validar(control('  a  '))).toEqual({ longitudMinima: { min: 2 } });
    expect(validar(control('  ab  '))).toBeNull();
  });

  it('por encima del máximo → longitudMaxima, también con espacios en los extremos', () => {
    expect(validar(control('a'.repeat(11)))).toEqual({ longitudMaxima: { max: 10 } });
    expect(validar(control(`  ${'a'.repeat(10)}  `))).toBeNull();
    expect(validar(control(` ${'a'.repeat(11)} `))).toEqual({ longitudMaxima: { max: 10 } });
  });

  it('admite acentos, apóstrofes y guiones', () => {
    expect(validar(control("l'Alcúdia"))).toBeNull();
    expect(validar(control('Sant-Joan'))).toBeNull();
    expect(validar(control('Ñoño'))).toBeNull();
  });
});

describe('hoyLocal', () => {
  it('usa los componentes locales de la fecha', () => {
    expect(hoyLocal(new Date(2026, 11, 7, 23, 59, 59))).toBe('2026-12-07');
    expect(hoyLocal(new Date(2026, 0, 1, 0, 0, 1))).toBe('2026-01-01');
  });

  it('es el día local justo después de medianoche', () => {
    expect(hoyLocal(new Date(2026, 5, 15, 0, 30))).toBe('2026-06-15');
  });

  it('es el día local, no el UTC, cerca de medianoche', () => {
    const casi = new Date(2026, 5, 15, 23, 30);

    expect(hoyLocal(casi)).toBe('2026-06-15');
  });
});

describe('fechaDesdeHoy', () => {
  const validar = fechaDesdeHoy(() => '2026-12-17');

  it('ayer es fechaPasada', () => {
    expect(validar(control('2026-12-16'))).toEqual({ fechaPasada: true });
  });

  it('hoy y mañana son válidas', () => {
    expect(validar(control('2026-12-17'))).toBeNull();
    expect(validar(control('2026-12-18'))).toBeNull();
  });

  it('un día inexistente o un texto no fecha es fechaInvalida', () => {
    expect(validar(control('2026-02-30'))).toEqual({ fechaInvalida: true });
    expect(validar(control('2026-13-01'))).toEqual({ fechaInvalida: true });
    expect(validar(control('2026-12-00'))).toEqual({ fechaInvalida: true });
    expect(validar(control('2027-04-31'))).toEqual({ fechaInvalida: true });
    expect(validar(control('hola'))).toEqual({ fechaInvalida: true });
    expect(validar(control('17/12/2026'))).toEqual({ fechaInvalida: true });
  });

  it('el 29 de febrero solo existe en año bisiesto', () => {
    expect(fechaDesdeHoy(() => '2020-01-01')(control('2028-02-29'))).toBeNull();
    expect(fechaDesdeHoy(() => '2020-01-01')(control('2027-02-29'))).toEqual({
      fechaInvalida: true,
    });
  });

  it('vacío no da error: lo resuelve required', () => {
    expect(validar(control(''))).toBeNull();
  });

  it('evalúa «hoy» en cada validación', () => {
    let hoy = '2026-12-17';
    const dinamico = fechaDesdeHoy(() => hoy);

    expect(dinamico(control('2026-12-17'))).toBeNull();
    hoy = '2026-12-18';
    expect(dinamico(control('2026-12-17'))).toEqual({ fechaPasada: true });
  });
});

describe('opcionDe', () => {
  const validar = opcionDe(['a', 'b']);

  it('acepta un id de la lista', () => {
    expect(validar(control('a'))).toBeNull();
  });

  it('rechaza un id inexistente', () => {
    expect(validar(control('c'))).toEqual({ opcionInvalida: true });
  });

  it('vacío no da error: lo resuelve required', () => {
    expect(validar(control(''))).toBeNull();
  });
});

describe('fechaDisponible', () => {
  const estados: Record<string, 'disponible' | 'parcial' | 'ocupado' | 'desconocido'> = {
    '2027-04-10': 'disponible',
    '2027-04-11': 'parcial',
    '2027-04-12': 'ocupado',
  };
  const validar = fechaDisponible((fecha) => estados[fecha] ?? 'desconocido');

  it('una fecha ocupada → fechaOcupada', () => {
    expect(validar(control('2027-04-12'))).toEqual({ fechaOcupada: true });
  });

  it('disponible y parcial son válidas', () => {
    expect(validar(control('2027-04-10'))).toBeNull();
    expect(validar(control('2027-04-11'))).toBeNull();
  });

  it('desconocido (sin datos, cargando, error o fuera de ventana) nunca invalida', () => {
    expect(validar(control('2027-05-01'))).toBeNull();
  });

  it('vacío o mal formado no se evalúa: lo resuelven required y fechaDesdeHoy', () => {
    expect(validar(control(''))).toBeNull();
    expect(validar(control(null))).toBeNull();
    expect(validar(control('2027-02-30'))).toBeNull();
    expect(validar(control('mañana'))).toBeNull();
  });

  it('consulta el estado en cada evaluación', () => {
    let estado: 'ocupado' | 'disponible' = 'disponible';
    const dinamico = fechaDisponible(() => estado);
    expect(dinamico(control('2027-04-12'))).toBeNull();
    estado = 'ocupado';
    expect(dinamico(control('2027-04-12'))).toEqual({ fechaOcupada: true });
  });
});

describe('duracionValida', () => {
  const con = (minutos: number) => duracionValida(() => minutos);

  it('acepta de 30 min a 24 h en pasos de 10', () => {
    expect(con(30)(control(0))).toBeNull();
    expect(con(0)(control(2))).toBeNull();
    expect(con(30)(control(2))).toBeNull();
    expect(con(0)(control(24))).toBeNull();
  });

  it('el campo de horas vacío cuenta como 0', () => {
    expect(con(30)(control(null))).toBeNull();
    expect(con(30)(control(''))).toBeNull();
    expect(con(0)(control(null))).toEqual({ duracionInvalida: true });
  });

  it('por debajo de 30 min es duracionInvalida', () => {
    expect(con(20)(control(0))).toEqual({ duracionInvalida: true });
    expect(con(10)(control(0))).toEqual({ duracionInvalida: true });
    expect(con(0)(control(0))).toEqual({ duracionInvalida: true });
  });

  it('de más de 24 h es duracionExcesiva', () => {
    expect(con(10)(control(24))).toEqual({ duracionExcesiva: true });
    expect(con(0)(control(25))).toEqual({ duracionExcesiva: true });
    expect(con(50)(control(24))).toEqual({ duracionExcesiva: true });
  });

  it('horas negativas, decimales o no numéricas son duracionInvalida', () => {
    expect(con(30)(control(-1))).toEqual({ duracionInvalida: true });
    expect(con(30)(control(1.5))).toEqual({ duracionInvalida: true });
    expect(con(30)(control(NaN))).toEqual({ duracionInvalida: true });
    expect(con(30)(control('2'))).toEqual({ duracionInvalida: true });
  });

  it('un minuto que no es múltiplo del paso es duracionInvalida', () => {
    expect(con(35)(control(1))).toEqual({ duracionInvalida: true });
  });

  it('minutosDeDuracion suma horas y minutos', () => {
    expect(minutosDeDuracion(2, 30)).toBe(150);
    expect(minutosDeDuracion(null, 40)).toBe(40);
    expect(minutosDeDuracion(-1, 0)).toBeNull();
  });
});

describe('horaDisponible', () => {
  const con = (contexto: ContextoHora) => horaDisponible(() => contexto);
  const AHORA = new Date(2027, 2, 15, 10, 0);

  it('una hora vacía es requerida en cualquier modo', () => {
    expect(con({ modo: 'pendiente' })(control(''))).toEqual({ requerido: true });
    expect(con({ modo: 'lista', horas: ['10:00'] })(control(''))).toEqual({ requerido: true });
    expect(con({ modo: 'manual', hoy: false, ahora: AHORA })(control(''))).toEqual({
      requerido: true,
    });
  });

  it('con la lista, solo valen las horas de la lista', () => {
    const v = con({ modo: 'lista', horas: ['10:00', '10:10'] });
    expect(v(control('10:10'))).toBeNull();
    expect(v(control('10:20'))).toEqual({ horaNoDisponible: true });
  });

  it('sin comprobar todavía, una hora con valor no vale', () => {
    expect(con({ modo: 'pendiente' })(control('10:00'))).toEqual({ horaNoDisponible: true });
  });

  describe('a mano', () => {
    it('exige el formato HH:mm', () => {
      const v = con({ modo: 'manual', hoy: false, ahora: AHORA });
      expect(v(control('10:00'))).toBeNull();
      expect(v(control('23:50'))).toBeNull();
      for (const malo of ['1000', '24:00', '10:60', '9:30', 'abc', '10:0']) {
        expect(v(control(malo))).toEqual({ horaInvalida: true });
      }
    });

    it('hoy no admite una hora anterior a ahora más 6 h', () => {
      const v = con({ modo: 'manual', hoy: true, ahora: AHORA });
      expect(v(control('15:50'))).toEqual({ horaPasada: true });
      expect(v(control('16:00'))).toBeNull();
      expect(v(control('23:50'))).toBeNull();
    });

    it('hoy, pasadas las 17:50 ninguna hora vale', () => {
      const v = con({ modo: 'manual', hoy: true, ahora: new Date(2027, 2, 15, 17, 51) });
      expect(v(control('23:50'))).toEqual({ horaPasada: true });
    });

    it('otro día admite cualquier hora', () => {
      const v = con({ modo: 'manual', hoy: false, ahora: new Date(2027, 2, 15, 23, 0) });
      expect(v(control('00:00'))).toBeNull();
    });
  });
});
