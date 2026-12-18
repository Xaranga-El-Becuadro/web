import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ampliarYFundir,
  candidatosDelDia,
  estadoDelDia,
  horasValidas,
  type Bloque,
} from './horarios.ts';
import { inicioDelDia, MS_HORA, MS_MINUTO } from './zona-horaria.ts';

/** Instante de `HH:MM` de una fecha; válido en días de 24 h. */
function a(fecha: string, hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return inicioDelDia(fecha) + (h * 60 + m) * MS_MINUTO;
}

function bloque(f1: string, h1: string, f2: string, h2: string): Bloque {
  return { inicio: a(f1, h1), fin: a(f2, h2) };
}

const DIA = '2027-04-10';
const ACTUACION = [bloque(DIA, '12:00', DIA, '14:00')];

describe('candidatosDelDia', () => {
  it('un día normal tiene 144 inicios cada 10 minutos de 00:00 a 23:50', () => {
    const c = candidatosDelDia(DIA);
    assert.equal(c.length, 144);
    assert.equal(c[0].etiqueta, '00:00');
    assert.equal(c[143].etiqueta, '23:50');
    assert.equal(c[0].instante, inicioDelDia(DIA));
    assert.equal(c[1].instante - c[0].instante, 10 * MS_MINUTO);
  });

  it('primavera (2027-03-28): sin las horas inexistentes y con 138 inicios', () => {
    const c = candidatosDelDia('2027-03-28');
    const etiquetas = c.map((x) => x.etiqueta);
    assert.equal(c.length, 138);
    assert.ok(!etiquetas.some((e) => e.startsWith('02:')));
    const i = etiquetas.indexOf('01:50');
    assert.equal(etiquetas[i + 1], '03:00');
    assert.equal(c[i + 1].instante - c[i].instante, 10 * MS_MINUTO);
    assert.equal(etiquetas[etiquetas.length - 1], '23:50');
  });

  it('otoño (2027-10-31): 144 inicios y cada etiqueta una sola vez, la de verano', () => {
    const c = candidatosDelDia('2027-10-31');
    const etiquetas = c.map((x) => x.etiqueta);
    assert.equal(c.length, 144);
    assert.equal(new Set(etiquetas).size, 144);
    const inicio = inicioDelDia('2027-10-31');
    assert.equal(c[etiquetas.indexOf('02:00')].instante, inicio + 2 * MS_HORA);
    assert.equal(c[etiquetas.indexOf('03:00')].instante, inicio + 4 * MS_HORA);
    assert.equal(etiquetas[etiquetas.length - 1], '23:50');
  });
});

describe('ampliarYFundir', () => {
  it('amplía 90 minutos por lado: 12:00-14:00 bloquea 10:30-15:30', () => {
    const [b] = ampliarYFundir(ACTUACION);
    assert.equal(b.inicio, a(DIA, '10:30'));
    assert.equal(b.fin, a(DIA, '15:30'));
  });

  it('funde los solapados y deja separados los que no se tocan', () => {
    const fundidos = ampliarYFundir([
      bloque(DIA, '20:00', DIA, '21:00'),
      bloque(DIA, '10:00', DIA, '12:00'),
      bloque(DIA, '11:00', DIA, '13:00'),
    ]);
    assert.equal(fundidos.length, 2);
    assert.equal(fundidos[0].inicio, a(DIA, '08:30'));
    assert.equal(fundidos[0].fin, a(DIA, '14:30'));
  });

  it('ignora bloques vacíos o invertidos y no modifica la entrada', () => {
    const entrada = [
      { inicio: a(DIA, '10:00'), fin: a(DIA, '10:00') },
      { inicio: a(DIA, '10:00'), fin: a(DIA, '09:00') },
      bloque(DIA, '12:00', DIA, '13:00'),
    ];
    const copia = JSON.stringify(entrada);
    assert.equal(ampliarYFundir(entrada).length, 1);
    assert.equal(JSON.stringify(entrada), copia);
  });
});

describe('horasValidas', () => {
  it('30 min con una actuación 12:00-14:00: 10:00 y 15:30 valen; 10:10 y 15:20 no', () => {
    const horas = horasValidas(DIA, 30, ACTUACION);
    assert.ok(horas.includes('10:00'));
    assert.ok(horas.includes('15:30'));
    assert.ok(!horas.includes('10:10'));
    assert.ok(!horas.includes('15:20'));
    assert.equal(horas.length, 61 + 51);
  });

  it('2 h con la misma actuación: 08:30 y 15:30 valen; 08:40 no', () => {
    const horas = horasValidas(DIA, 120, ACTUACION);
    assert.ok(horas.includes('08:30'));
    assert.ok(horas.includes('15:30'));
    assert.ok(!horas.includes('08:40'));
    assert.ok(!horas.includes('10:00'));
  });

  it('el margen no se duplica: un hueco de exactamente 30 min admite una actuación de 30', () => {
    // 08:00-10:00 bloquea hasta 11:30 y 13:30-15:00 desde 12:00.
    const b = [bloque(DIA, '08:00', DIA, '10:00'), bloque(DIA, '13:30', DIA, '15:00')];
    const horas = horasValidas(DIA, 30, b);
    assert.ok(horas.includes('11:30'));
    assert.ok(!horas.includes('11:40'));
    assert.ok(!horas.includes('11:20'));
    assert.ok(!horasValidas(DIA, 40, b).includes('11:30'));
  });

  it('solapados y consecutivos se funden', () => {
    const solapados = [bloque(DIA, '10:00', DIA, '12:00'), bloque(DIA, '11:00', DIA, '13:00')];
    const horas = horasValidas(DIA, 30, solapados);
    assert.ok(horas.includes('08:00'));
    assert.ok(!horas.includes('08:10'));
    assert.ok(horas.includes('14:30'));
    assert.ok(!horas.includes('14:20'));

    const consecutivos = [bloque(DIA, '10:00', DIA, '12:00'), bloque(DIA, '12:00', DIA, '14:00')];
    const h = horasValidas(DIA, 30, consecutivos);
    assert.ok(h.includes('08:00') && !h.includes('08:10'));
    assert.ok(h.includes('15:30') && !h.includes('15:20'));
  });

  it('un evento de día completo deja su día sin horas y libera el siguiente desde las 01:30', () => {
    const completo = [{ inicio: inicioDelDia(DIA), fin: inicioDelDia('2027-04-11') }];
    assert.deepEqual(horasValidas(DIA, 30, completo), []);
    const siguiente = horasValidas('2027-04-11', 30, completo);
    assert.equal(siguiente[0], '01:30');
  });

  it('varios días: los intermedios no tienen horas y los extremos las recortan', () => {
    const b = [bloque(DIA, '20:00', '2027-04-13', '03:00')];
    assert.deepEqual(horasValidas('2027-04-11', 30, b), []);
    assert.deepEqual(horasValidas('2027-04-12', 30, b), []);
    assert.equal(horasValidas(DIA, 30, b).at(-1), '18:00');
    assert.equal(horasValidas('2027-04-13', 30, b)[0], '04:30');
  });

  it('cruza la medianoche: respeta los dos días', () => {
    const b = [bloque('2027-04-09', '23:00', DIA, '01:00')];
    assert.equal(horasValidas('2027-04-09', 30, b).at(-1), '21:00');
    assert.equal(horasValidas(DIA, 30, b)[0], '02:30');
  });

  it('cruza el fin de mes y de año', () => {
    const mes = [bloque('2027-04-30', '22:00', '2027-05-01', '01:00')];
    assert.equal(horasValidas('2027-04-30', 30, mes).at(-1), '20:00');
    assert.equal(horasValidas('2027-05-01', 30, mes)[0], '02:30');

    const anio = [bloque('2027-12-31', '23:00', '2028-01-01', '01:00')];
    assert.equal(horasValidas('2027-12-31', 30, anio).at(-1), '21:00');
    assert.equal(horasValidas('2028-01-01', 30, anio)[0], '02:30');
  });

  it('una actuación del día anterior y otra del posterior recortan los extremos', () => {
    const b = [
      bloque('2027-04-09', '22:00', '2027-04-10', '00:30'),
      bloque('2027-04-11', '01:00', '2027-04-11', '02:00'),
    ];
    const horas = horasValidas(DIA, 30, b);
    assert.equal(horas[0], '02:00');
    assert.equal(horas.at(-1), '23:00');
  });

  it('una actuación de 24 h cabe si acaba justo en el límite de la separación', () => {
    const b = [bloque('2027-04-11', '01:30', '2027-04-11', '03:00')];
    const horas = horasValidas(DIA, 1440, b);
    assert.ok(horas.includes('00:00'));
    assert.ok(!horas.includes('00:10'));
  });

  it('sin bloques valen todas', () => {
    assert.equal(horasValidas(DIA, 30, []).length, 144);
    assert.equal(horasValidas(DIA, 1440, []).length, 144);
  });

  it('antelación: hoy empieza 6 h después de ahora y mañana depende de ahora', () => {
    const ahora = a(DIA, '12:00');
    const hoy = horasValidas(DIA, 30, [], ahora);
    assert.equal(hoy[0], '18:00');
    assert.equal(hoy.at(-1), '23:50');
    assert.equal(horasValidas('2027-04-11', 30, [], ahora).length, 144);

    const tarde = a(DIA, '20:00');
    assert.deepEqual(horasValidas(DIA, 30, [], tarde), []);
    assert.equal(horasValidas('2027-04-11', 30, [], tarde)[0], '02:00');
  });

  it('un inicio exactamente en ahora + 6 h es válido', () => {
    const ahora = a(DIA, '12:05');
    assert.equal(horasValidas(DIA, 30, [], ahora)[0], '18:10');
    assert.equal(horasValidas(DIA, 30, [], a(DIA, '12:00'))[0], '18:00');
  });

  it('marzo: la duración es tiempo real (5 h desde las 00:00 acaban a las 06:00)', () => {
    // Un bloque desde las 06:30 locales bloquea desde las 05:00 (03:00 UTC).
    const b = [{ inicio: Date.UTC(2027, 2, 28, 4, 30), fin: Date.UTC(2027, 2, 28, 5, 30) }];
    const horas = horasValidas('2027-03-28', 300, b);
    assert.ok(!horas.includes('00:00'));
    assert.ok(!horas.some((h) => h.startsWith('02:')));
    assert.equal(horasValidas('2027-03-28', 30, b).includes('09:00'), true);
    assert.equal(horasValidas('2027-03-28', 30, b).includes('08:50'), false);
  });

  it('octubre: ofrece la primera repetición y respeta el bloque en la segunda', () => {
    // Bloque desde las 02:30 CET (01:30 UTC): ampliado desde las 00:00 UTC.
    const b = [{ inicio: Date.UTC(2027, 9, 31, 1, 30), fin: Date.UTC(2027, 9, 31, 2, 30) }];
    const horas = horasValidas('2027-10-31', 30, b);
    assert.ok(horas.includes('01:30'));
    assert.ok(!horas.includes('01:40'));
    assert.ok(!horas.includes('02:00'));
    assert.equal(new Set(horas).size, horas.length);
  });
});

describe('estadoDelDia', () => {
  it('sin bloques es disponible', () => {
    assert.equal(estadoDelDia(DIA, []), 'disponible');
  });

  it('con una actuación es parcial', () => {
    assert.equal(estadoDelDia(DIA, ACTUACION), 'parcial');
  });

  it('sin ninguna hora de 30 min es ocupado', () => {
    assert.equal(estadoDelDia(DIA, [bloque(DIA, '01:00', DIA, '23:00')]), 'ocupado');
    assert.equal(
      estadoDelDia(DIA, [{ inicio: inicioDelDia(DIA), fin: inicioDelDia('2027-04-11') }]),
      'ocupado',
    );
  });

  it('parcial exactamente cuando queda alguna hora de 30 min', () => {
    for (const fin of ['23:00', '22:50', '22:40']) {
      const b = [bloque(DIA, '00:00', DIA, fin)];
      const hay = horasValidas(DIA, 30, b).length > 0;
      assert.equal(estadoDelDia(DIA, b), hay ? 'parcial' : 'ocupado');
    }
  });
});
