import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calcularMes, type Bloque, type EstadoDisponibilidad } from './disponibilidad.ts';
import { horasValidas } from './horarios.ts';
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

  it('la separación es de 90 min: 01:00-23:00 con sus 90 min por lado lo deja ocupado', () => {
    assert.equal(
      estado('2027-04', '2027-04-10', [bloque('2027-04-10', '01:00', '2027-04-10', '23:00')]),
      'ocupado',
    );
  });

  it('hueco de exactamente 30 min tras la separación: parcial; de 20 min: ocupado', () => {
    // 00:00-10:00 bloquea hasta 11:30; 13:30-24:00 bloquea desde 12:00 (hueco de 30 min).
    const justo = [
      bloque('2027-04-10', '00:00', '2027-04-10', '10:00'),
      bloque('2027-04-10', '13:30', '2027-04-11', '00:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', justo), 'parcial');
    const corto = [
      bloque('2027-04-10', '00:00', '2027-04-10', '10:00'),
      bloque('2027-04-10', '13:20', '2027-04-11', '00:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', corto), 'ocupado');
  });

  it('bloques solapados y contiguos se funden', () => {
    const solapados = [
      bloque('2027-04-10', '00:00', '2027-04-10', '12:00'),
      bloque('2027-04-10', '10:00', '2027-04-11', '00:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', solapados), 'ocupado');
    const contiguos = [
      bloque('2027-04-10', '00:00', '2027-04-10', '12:00'),
      bloque('2027-04-10', '12:00', '2027-04-11', '00:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', contiguos), 'ocupado');
  });

  it('un bloque dentro de otro no cambia el resultado', () => {
    const b = [
      bloque('2027-04-10', '10:00', '2027-04-10', '12:00'),
      bloque('2027-04-10', '10:30', '2027-04-10', '11:00'),
    ];
    assert.equal(estado('2027-04', '2027-04-10', b), 'parcial');
  });

  it('evento de día completo: ocupado ese día y libre el siguiente salvo los primeros 90 min', () => {
    const b = [{ inicio: inicioDelDia('2027-04-10'), fin: inicioDelDia('2027-04-11') }];
    const e = estados('2027-04', b);
    assert.equal(e['2027-04-10'], 'ocupado');
    assert.equal(e['2027-04-11'], 'parcial');
    assert.equal(e['2027-04-12'], 'disponible');
    assert.equal(e['2027-04-09'], 'parcial');
  });

  describe('eventos de varios días', () => {
    it('los días intermedios son ocupado y el de inicio, parcial', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-13', '03:00')]);
      assert.equal(e['2027-04-10'], 'parcial');
      assert.equal(e['2027-04-11'], 'ocupado');
      assert.equal(e['2027-04-12'], 'ocupado');
    });

    it('sin corte de madrugada: un fin a las 05:00 deja libre el resto del día de fin', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-11', '05:00')]);
      assert.equal(e['2027-04-11'], 'parcial');
    });

    it('un fin a las 23:00 del día de fin lo deja ocupado', () => {
      const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-11', '23:00')]);
      assert.equal(e['2027-04-11'], 'ocupado');
    });

    it('cruza el fin de mes: el primer día del mes siguiente es parcial', () => {
      const b = [bloque('2027-04-30', '22:00', '2027-05-01', '08:00')];
      assert.equal(estado('2027-05', '2027-05-01', b), 'parcial');
      assert.equal(estado('2027-04', '2027-04-30', b), 'parcial');
    });

    it('cruza el fin de año (bisiesto incluido)', () => {
      const b = [bloque('2027-12-31', '22:00', '2028-01-01', '08:00')];
      assert.equal(estado('2028-01', '2028-01-01', b), 'parcial');
      const bisiesto = [bloque('2028-02-28', '22:00', '2028-03-01', '08:00')];
      assert.equal(estado('2028-02', '2028-02-29', bisiesto), 'ocupado');
    });
  });

  it('fin exactamente a medianoche: el día siguiente solo pierde sus primeros 90 min', () => {
    const e = estados('2027-04', [bloque('2027-04-10', '20:00', '2027-04-11', '00:00')]);
    assert.equal(e['2027-04-10'], 'parcial');
    assert.equal(e['2027-04-11'], 'parcial');
    assert.equal(e['2027-04-12'], 'disponible');
  });

  it('bloque que cruza el cambio de hora de primavera (2027-03-28)', () => {
    const b = [
      { inicio: a('2027-03-27', '22:00'), fin: inicioDelDia('2027-03-28') + 7 * 3_600_000 },
    ];
    const e = estados('2027-03', b);
    assert.equal(e['2027-03-27'], 'parcial');
    assert.equal(e['2027-03-28'], 'parcial');
  });

  it('día de 23 h y de 25 h: se calcula con su duración real', () => {
    for (const [fecha, siguiente] of [
      ['2027-03-28', '2027-03-29'],
      ['2027-10-31', '2027-11-01'],
    ]) {
      const inicioDia = inicioDelDia(fecha);
      const finDia = inicioDelDia(siguiente);
      const separacion = 90 * MS_MINUTO;
      // La separación cubre todo el día salvo, como mucho, el último inicio (a 10 min del final).
      const ocupado = [{ inicio: inicioDia + 3_600_000, fin: finDia - separacion - 5 * MS_MINUTO }];
      assert.equal(estado(fecha.slice(0, 7), fecha, ocupado), 'ocupado');
      const parcial = [
        { inicio: inicioDia + 3_600_000, fin: finDia - separacion - 10 * MS_MINUTO },
      ];
      assert.equal(estado(fecha.slice(0, 7), fecha, parcial), 'parcial');
    }
  });

  it('bloque que empieza antes del mes o acaba después', () => {
    const antes = [bloque('2027-03-31', '22:00', '2027-04-02', '10:00')];
    const e = estados('2027-04', antes);
    assert.equal(e['2027-04-01'], 'ocupado');
    assert.equal(e['2027-04-02'], 'parcial');
    assert.equal(e['2027-04-03'], 'disponible');

    const despues = [bloque('2027-04-29', '22:00', '2027-05-03', '10:00')];
    const f = estados('2027-04', despues);
    assert.equal(f['2027-04-29'], 'parcial');
    assert.equal(f['2027-04-30'], 'ocupado');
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
    assert.equal(
      estado('2027-04', '2027-04-10', [bloque('2027-04-10', '00:30', '2027-04-10', '01:00')]),
      'parcial',
    );
  });

  it('coherencia: parcial solo si hay alguna hora de 30 min, en todo un mes', () => {
    const bloques: Bloque[] = [];
    for (let d = 1; d <= 28; d++) {
      const fecha = `2027-04-${String(d).padStart(2, '0')}`;
      const inicio = (d * 37) % 20;
      const fin = Math.min(24, inicio + 1 + ((d * 5) % 9));
      bloques.push({
        inicio: a(fecha, `${String(inicio).padStart(2, '0')}:00`),
        fin: a(fecha, '00:00') + fin * 3_600_000,
      });
    }
    bloques.push(bloque('2027-04-14', '20:00', '2027-04-16', '09:00'));
    for (const { fecha, estado } of calcularMes('2027-04', bloques)) {
      const hay = horasValidas(fecha, 30, bloques).length;
      assert.equal(estado === 'ocupado', hay === 0, fecha);
      assert.equal(estado === 'disponible', hay === 144, fecha);
    }
  });

  it('un mes con 200 bloques se calcula en pocos milisegundos', () => {
    const bloques: Bloque[] = Array.from({ length: 200 }, (_, i) => ({
      inicio: inicioDelDia('2027-04-01') + i * 3 * 3_600_000,
      fin: inicioDelDia('2027-04-01') + i * 3 * 3_600_000 + 3_600_000,
    }));
    const t0 = performance.now();
    calcularMes('2027-04', bloques);
    assert.ok(performance.now() - t0 < 100);
  });
});
