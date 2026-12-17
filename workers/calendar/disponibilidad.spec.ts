import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACTUACION_MINIMA_MS,
  calcularMes,
  CORTE_MADRUGADA_MIN,
  MARGEN_MS,
  type Bloque,
  type EstadoDisponibilidad,
} from './disponibilidad.ts';
import { inicioDelDia, MS_MINUTO } from './zona-horaria.ts';

/** Instante de `HH:MM` de una fecha; válido en días de 24 h. */
function a(fecha: string, hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return inicioDelDia(fecha) + (h * 60 + m) * MS_MINUTO;
}

function bloque(f1: string, h1: string, f2: string, h2: string): Bloque {
  return { inicio: a(f1, h1), fin: a(f2, h2) };
}

function estados(mes: string, bloques: Bloque[]): Record<string, EstadoDisponibilidad> {
  return Object.fromEntries(calcularMes(mes, bloques).map((d) => [d.fecha, d.estado]));
}

function estado(mes: string, fecha: string, bloques: Bloque[]): EstadoDisponibilidad {
  return estados(mes, bloques)[fecha];
}

describe('constantes de negocio', () => {
  it('actuación mínima 30 min, margen 60 min y corte a las 06:00', () => {
    assert.equal(ACTUACION_MINIMA_MS, 30 * 60_000);
    assert.equal(MARGEN_MS, 60 * 60_000);
    assert.equal(CORTE_MADRUGADA_MIN, 360);
  });
});

describe('calcularMes', () => {
  it('un mes sin bloques es todo disponible', () => {
    const dias = calcularMes('2027-04', []);
    assert.equal(dias.length, 30);
    assert.ok(dias.every((d) => d.estado === 'disponible'));
  });

  it('febrero bisiesto tiene 29 días', () => {
    assert.equal(calcularMes('2028-02', []).length, 29);
  });

  it('una actuación deja el día parcial y no toca los demás', () => {
    const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-10', '22:00')]);
    assert.equal(e['2027-04-10'], 'parcial');
    assert.equal(e['2027-04-09'], 'disponible');
    assert.equal(e['2027-04-11'], 'disponible');
  });

  it('una actuación que ocupa casi todo el día con márgenes lo deja ocupado', () => {
    // 01:00-23:00 ampliado a 00:00-24:00
    assert.equal(
      estado('2027-04', '2027-04-10', [bloque('2027-04-10', '01:00', '2027-04-10', '23:00')]),
      'ocupado',
    );
  });

  it('dos actuaciones con hueco mayor de 30 min tras márgenes: parcial', () => {
    // 08:00-10:00 -> libre desde 11:00; 12:30-14:30 -> libre hasta 11:30: hueco de 30 min exactos...
    // Aquí 13:00 deja 11:00-12:00 = 60 min.
    const b = [
      bloque('2027-04-10', '08:00', '2027-04-10', '10:00'),
      bloque('2027-04-10', '13:00', '2027-04-10', '15:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', b), 'parcial');
  });

  it('hueco exactamente de 30 min tras márgenes: parcial', () => {
    // El primer bloque acaba a las 10:00 (margen hasta 11:00) y el segundo empieza a las 12:30 (margen desde 11:30).
    // Para aislar ese hueco, los extremos del día quedan cubiertos con márgenes.
    const b = [
      bloque('2027-04-10', '00:00', '2027-04-10', '10:00'),
      bloque('2027-04-10', '12:30', '2027-04-10', '24:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', b), 'parcial');
  });

  it('hueco de 29 min tras márgenes: ocupado', () => {
    const b = [
      bloque('2027-04-10', '00:00', '2027-04-10', '10:00'),
      bloque('2027-04-10', '12:29', '2027-04-10', '24:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', b), 'ocupado');
  });

  it('bloques solapados se funden', () => {
    const b = [
      bloque('2027-04-10', '00:00', '2027-04-10', '12:00'),
      bloque('2027-04-10', '10:00', '2027-04-10', '24:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', b), 'ocupado');
  });

  it('bloques contiguos se funden', () => {
    const b = [
      bloque('2027-04-10', '00:00', '2027-04-10', '12:00'),
      bloque('2027-04-10', '12:00', '2027-04-10', '24:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', b), 'ocupado');
  });

  it('un bloque dentro de otro no cambia el resultado', () => {
    const b = [
      bloque('2027-04-10', '10:00', '2027-04-10', '12:00'),
      bloque('2027-04-10', '10:30', '2027-04-10', '11:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', b), 'parcial');
  });

  it('evento de día completo: ocupado', () => {
    const b = [{ inicio: inicioDelDia('2027-04-10'), fin: inicioDelDia('2027-04-11') }];
    const e = estados('2027-04', b);
    assert.equal(e['2027-04-10'], 'ocupado');
    assert.equal(e['2027-04-11'], 'disponible');
    assert.equal(e['2027-04-09'], 'disponible');
  });

  describe('eventos de varios días', () => {
    it('los días intermedios son ocupado', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-13', '03:00')]);
      assert.equal(e['2027-04-11'], 'ocupado');
      assert.equal(e['2027-04-12'], 'ocupado');
    });

    it('el día de inicio cuenta solo su tramo', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-13', '03:00')]);
      assert.equal(e['2027-04-10'], 'parcial');
    });

    it('fin antes de las 06:00: no cuenta en el día de fin', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-11', '05:59')]);
      assert.equal(e['2027-04-11'], 'disponible');
    });

    it('fin exactamente a las 06:00: no cuenta en el día de fin', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-11', '06:00')]);
      assert.equal(e['2027-04-11'], 'disponible');
    });

    it('fin pasadas las 06:00: el día de fin queda ocupado', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-11', '06:01')]);
      assert.equal(e['2027-04-11'], 'ocupado');
    });

    it('fin a las 06:00 y unos segundos: bloquea el día de fin', () => {
      const e = estados('2027-04', [
        { inicio: a('2027-04-10', '20:00'), fin: a('2027-04-11', '06:00') + 30_000 },
      ]);
      assert.equal(e['2027-04-11'], 'ocupado');
    });

    it('cruza el fin de mes: el primer día del mes siguiente depende del corte', () => {
      const largo = [bloque('2027-04-30', '22:00', '2027-05-01', '08:00')];
      assert.equal(estado('2027-05', '2027-05-01', largo), 'ocupado');
      assert.equal(estado('2027-04', '2027-04-30', largo), 'parcial');
      const corto = [bloque('2027-04-30', '22:00', '2027-05-01', '04:00')];
      assert.equal(estado('2027-05', '2027-05-01', corto), 'disponible');
    });
  });

  it('fin exactamente a medianoche pertenece al día anterior', () => {
    const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-11', '00:00')]);
    assert.equal(e['2027-04-10'], 'parcial');
    assert.equal(e['2027-04-11'], 'disponible');
  });

  it('varios días terminando a medianoche: el último día completo queda ocupado', () => {
    const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-12', '00:00')]);
    assert.equal(e['2027-04-11'], 'ocupado');
    assert.equal(e['2027-04-12'], 'disponible');
  });

  it('bloque que cruza el cambio de hora de primavera (2027-03-28)', () => {
    const b = [
      { inicio: a('2027-03-27', '22:00'), fin: inicioDelDia('2027-03-28') + 7 * 3_600_000 },
    ];
    // Acaba a las 08:00 locales (23 h de día): pasa del corte.
    const e = estados('2027-03', b);
    assert.equal(e['2027-03-27'], 'parcial');
    assert.equal(e['2027-03-28'], 'ocupado');
  });

  it('día de 23 h: el hueco se mide con la duración real', () => {
    // 01:00-... ampliado: ocupa desde 00:00 hasta 23 h de día: un hueco menor de 30 min es ocupado.
    const inicioDia = inicioDelDia('2027-03-28');
    const finDia = inicioDelDia('2027-03-29');
    const b = [{ inicio: inicioDia + 3_600_000, fin: finDia - 3_600_000 - 20 * MS_MINUTO }];
    // Márgenes: ocupa todo salvo 20 min al final: ocupado.
    assert.equal(estado('2027-03', '2027-03-28', b), 'ocupado');
    const b2 = [{ inicio: inicioDia + 3_600_000, fin: finDia - 3_600_000 - 40 * MS_MINUTO }];
    assert.equal(estado('2027-03', '2027-03-28', b2), 'parcial');
  });

  it('día de 25 h (2027-10-31): se calcula con 25 horas', () => {
    const inicioDia = inicioDelDia('2027-10-31');
    const finDia = inicioDelDia('2027-11-01');
    const b = [{ inicio: inicioDia + 3_600_000, fin: finDia - 3_600_000 - 20 * MS_MINUTO }];
    assert.equal(estado('2027-10', '2027-10-31', b), 'ocupado');
    const b2 = [{ inicio: inicioDia + 3_600_000, fin: finDia - 3_600_000 - 40 * MS_MINUTO }];
    assert.equal(estado('2027-10', '2027-10-31', b2), 'parcial');
  });

  it('bloque recortado por el rango de la consulta empieza antes del mes', () => {
    // Empieza el 31 de marzo y acaba el 2 de abril a las 10:00: abril 1 es intermedio, abril 2 pasa del corte.
    const b = [bloque('2027-03-31', '22:00', '2027-04-02', '10:00')];
    const e = estados('2027-04', b);
    assert.equal(e['2027-04-01'], 'ocupado');
    assert.equal(e['2027-04-02'], 'ocupado');
    assert.equal(e['2027-04-03'], 'disponible');
  });

  it('bloque que acaba después del mes: ocupa hasta el último día', () => {
    const b = [bloque('2027-04-29', '22:00', '2027-05-03', '10:00')];
    const e = estados('2027-04', b);
    assert.equal(e['2027-04-29'], 'parcial');
    assert.equal(e['2027-04-30'], 'ocupado');
  });

  it('bloque totalmente fuera del mes no tiene efecto', () => {
    const b = [
      bloque('2027-03-10', '10:00', '2027-03-12', '10:00'),
      bloque('2027-05-10', '10:00', '2027-05-12', '10:00'),
    ];
    assert.ok(calcularMes('2027-04', b).every((d) => d.estado === 'disponible'));
  });

  it('un bloque con inicio >= fin se ignora', () => {
    const inicio = a('2027-04-10', '10:00');
    const e = estados('2027-04', [
      { inicio, fin: inicio },
      { inicio, fin: inicio - 1 },
    ]);
    assert.equal(e['2027-04-10'], 'disponible');
  });

  it('el margen afecta al día de inicio incluso en los extremos del día', () => {
    // Bloque 00:30-01:00: margen hasta 02:00; el resto del día sigue libre.
    assert.equal(
      estado('2027-04', '2027-04-10', [bloque('2027-04-10', '00:30', '2027-04-10', '01:00')]),
      'parcial',
    );
  });
});
