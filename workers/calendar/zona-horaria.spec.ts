import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  diasDelMes,
  duracionDelDia,
  fechaLocal,
  inicioDelDia,
  mesActual,
  minutosDelDia,
  MS_HORA,
  sumarDias,
  sumarMeses,
  transicionDelDia,
} from './zona-horaria.ts';

describe('transicionDelDia', () => {
  it('primavera (2027-03-28): 02:00 pasa a 03:00', () => {
    const t = transicionDelDia('2027-03-28');
    assert.deepEqual(t, {
      instante: Date.UTC(2027, 2, 28, 1),
      minutoAntes: 120,
      minutoDespues: 180,
    });
  });

  it('otoño (2027-10-31): 03:00 pasa a 02:00', () => {
    const t = transicionDelDia('2027-10-31');
    assert.deepEqual(t, {
      instante: Date.UTC(2027, 9, 31, 1),
      minutoAntes: 180,
      minutoDespues: 120,
    });
  });

  it('un día normal no tiene transición', () => {
    assert.equal(transicionDelDia('2027-01-15'), null);
    assert.equal(transicionDelDia('2027-07-15'), null);
    assert.equal(transicionDelDia('2027-03-27'), null);
    assert.equal(transicionDelDia('2027-10-30'), null);
  });
});

describe('inicioDelDia y duracionDelDia', () => {
  it('invierno: 00:00 en Madrid es 23:00 UTC del día anterior', () => {
    assert.equal(inicioDelDia('2027-01-15'), Date.UTC(2027, 0, 14, 23));
    assert.equal(duracionDelDia('2027-01-15'), 24 * MS_HORA);
  });

  it('verano: 00:00 en Madrid es 22:00 UTC del día anterior', () => {
    assert.equal(inicioDelDia('2027-07-15'), Date.UTC(2027, 6, 14, 22));
    assert.equal(duracionDelDia('2027-07-15'), 24 * MS_HORA);
  });

  it('cambio de primavera (2027-03-28): día de 23 h', () => {
    assert.equal(inicioDelDia('2027-03-28'), Date.UTC(2027, 2, 27, 23));
    assert.equal(inicioDelDia('2027-03-29'), Date.UTC(2027, 2, 28, 22));
    assert.equal(duracionDelDia('2027-03-28'), 23 * MS_HORA);
  });

  it('cambio de otoño (2027-10-31): día de 25 h', () => {
    assert.equal(inicioDelDia('2027-10-31'), Date.UTC(2027, 9, 30, 22));
    assert.equal(inicioDelDia('2027-11-01'), Date.UTC(2027, 9, 31, 23));
    assert.equal(duracionDelDia('2027-10-31'), 25 * MS_HORA);
  });

  it('los días contiguos a los cambios de hora duran 24 h', () => {
    assert.equal(duracionDelDia('2027-03-27'), 24 * MS_HORA);
    assert.equal(duracionDelDia('2027-03-29'), 24 * MS_HORA);
    assert.equal(duracionDelDia('2027-10-30'), 24 * MS_HORA);
    assert.equal(duracionDelDia('2027-11-01'), 24 * MS_HORA);
  });
});

describe('fechaLocal y minutosDelDia', () => {
  it('23:59 y 00:00 locales caen en días distintos', () => {
    const medianoche = inicioDelDia('2027-05-10');
    assert.equal(fechaLocal(medianoche - 60_000), '2027-05-09');
    assert.equal(minutosDelDia(medianoche - 60_000), 23 * 60 + 59);
    assert.equal(fechaLocal(medianoche), '2027-05-10');
    assert.equal(minutosDelDia(medianoche), 0);
  });

  it('una hora UTC tardía ya es el día siguiente en Madrid', () => {
    assert.equal(fechaLocal(Date.UTC(2027, 6, 14, 22, 30)), '2027-07-15');
    assert.equal(minutosDelDia(Date.UTC(2027, 6, 14, 22, 30)), 30);
  });

  it('el día de cambio de hora cuenta los minutos con la hora de pared', () => {
    assert.equal(minutosDelDia(inicioDelDia('2027-03-28') + 3 * MS_HORA), 4 * 60);
    assert.equal(minutosDelDia(inicioDelDia('2027-10-31') + 4 * MS_HORA), 3 * 60);
  });
});

describe('sumarDias', () => {
  it('pasa de mes y de año', () => {
    assert.equal(sumarDias('2027-01-31', 1), '2027-02-01');
    assert.equal(sumarDias('2027-12-31', 1), '2028-01-01');
    assert.equal(sumarDias('2027-03-01', -1), '2027-02-28');
    assert.equal(sumarDias('2028-03-01', -1), '2028-02-29');
  });
});

describe('diasDelMes', () => {
  it('tiene 28, 29, 30 y 31 días según el mes', () => {
    assert.equal(diasDelMes('2027-02').length, 28);
    assert.equal(diasDelMes('2028-02').length, 29);
    assert.equal(diasDelMes('2027-04').length, 30);
    assert.equal(diasDelMes('2027-01').length, 31);
  });

  it('empieza el día 01 y termina en el último', () => {
    const dias = diasDelMes('2028-02');
    assert.equal(dias[0], '2028-02-01');
    assert.equal(dias[28], '2028-02-29');
  });
});

describe('mesActual y sumarMeses', () => {
  it('mesActual usa la fecha de Madrid', () => {
    assert.equal(mesActual(Date.UTC(2027, 0, 31, 23, 30)), '2027-02');
    assert.equal(mesActual(Date.UTC(2027, 5, 15, 12)), '2027-06');
  });

  it('sumarMeses pasa de diciembre a enero y hacia atrás', () => {
    assert.equal(sumarMeses('2027-12', 1), '2028-01');
    assert.equal(sumarMeses('2027-01', -1), '2026-12');
    assert.equal(sumarMeses('2027-03', 12), '2028-03');
    assert.equal(sumarMeses('2027-03', 0), '2027-03');
  });
});
