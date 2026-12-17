import { FormControl } from '@angular/forms';
import {
  fechaDesdeHoy,
  fechaDisponible,
  hoyLocal,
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
