import {
  agruparHoras,
  finDeActuacion,
  formatearDuracion,
  sinInicioHoy,
} from './contacto.utilidades';

describe('finDeActuacion', () => {
  it('el mismo día', () => {
    expect(finDeActuacion('2027-04-10', '10:00', 150)).toEqual({
      fecha: '2027-04-10',
      hora: '12:30',
    });
  });

  it('acaba al día siguiente', () => {
    expect(finDeActuacion('2027-04-10', '23:00', 150)).toEqual({
      fecha: '2027-04-11',
      hora: '01:30',
    });
  });

  it('acaba exactamente a medianoche: es el día siguiente a las 00:00', () => {
    expect(finDeActuacion('2027-04-10', '22:00', 120)).toEqual({
      fecha: '2027-04-11',
      hora: '00:00',
    });
  });

  it('una actuación de 24 h acaba a la misma hora del día siguiente', () => {
    expect(finDeActuacion('2027-04-10', '12:00', 1440)).toEqual({
      fecha: '2027-04-11',
      hora: '12:00',
    });
  });

  it('cruza el fin de mes y el de año', () => {
    expect(finDeActuacion('2027-04-30', '23:00', 120)).toEqual({
      fecha: '2027-05-01',
      hora: '01:00',
    });
    expect(finDeActuacion('2027-12-31', '23:00', 120)).toEqual({
      fecha: '2028-01-01',
      hora: '01:00',
    });
    expect(finDeActuacion('2028-02-28', '23:30', 90)).toEqual({
      fecha: '2028-02-29',
      hora: '01:00',
    });
  });

  describe('cambios de hora (duración en tiempo real)', () => {
    it('primavera: 5 h desde las 00:00 acaban a las 06:00 (la hora de las 02:00 no existe)', () => {
      expect(finDeActuacion('2027-03-28', '00:00', 300)).toEqual({
        fecha: '2027-03-28',
        hora: '06:00',
      });
    });

    it('primavera: 1 h desde la 01:30 acaba a las 03:30', () => {
      expect(finDeActuacion('2027-03-28', '01:30', 60)).toEqual({
        fecha: '2027-03-28',
        hora: '03:30',
      });
    });

    it('otoño: 5 h desde las 00:00 acaban a las 04:00 (la hora de las 02:00 se repite)', () => {
      expect(finDeActuacion('2027-10-31', '00:00', 300)).toEqual({
        fecha: '2027-10-31',
        hora: '04:00',
      });
    });

    it('otoño: la hora repetida se toma en horario de verano', () => {
      // 02:30 de verano + 60 min real = 02:30 de invierno.
      expect(finDeActuacion('2027-10-31', '02:30', 60)).toEqual({
        fecha: '2027-10-31',
        hora: '02:30',
      });
      expect(finDeActuacion('2027-10-31', '02:30', 150)).toEqual({
        fecha: '2027-10-31',
        hora: '04:00',
      });
    });

    it('un día completo de 24 h desde las 00:00 en el cambio de otoño acaba a las 23:00', () => {
      expect(finDeActuacion('2027-10-31', '00:00', 1440)).toEqual({
        fecha: '2027-10-31',
        hora: '23:00',
      });
    });

    it('un día completo de 24 h desde las 00:00 en el cambio de primavera acaba a la 01:00', () => {
      expect(finDeActuacion('2027-03-28', '00:00', 1440)).toEqual({
        fecha: '2027-03-29',
        hora: '01:00',
      });
    });

    it('una hora inexistente de primavera se lleva a la siguiente hora real', () => {
      expect(finDeActuacion('2027-03-28', '02:30', 30)).toEqual({
        fecha: '2027-03-28',
        hora: '04:00',
      });
    });
  });
});

describe('agruparHoras', () => {
  it('reparte por franjas en los límites exactos', () => {
    const grupos = agruparHoras([
      '00:00',
      '05:50',
      '06:00',
      '11:50',
      '12:00',
      '19:50',
      '20:00',
      '23:50',
    ]);
    expect(grupos).toEqual([
      { franja: 'madrugada', horas: ['00:00', '05:50'] },
      { franja: 'manana', horas: ['06:00', '11:50'] },
      { franja: 'tarde', horas: ['12:00', '19:50'] },
      { franja: 'noche', horas: ['20:00', '23:50'] },
    ]);
  });

  it('omite las franjas vacías y conserva el orden', () => {
    expect(agruparHoras(['08:00', '08:10', '21:00'])).toEqual([
      { franja: 'manana', horas: ['08:00', '08:10'] },
      { franja: 'noche', horas: ['21:00'] },
    ]);
  });

  it('sin horas no hay grupos', () => {
    expect(agruparHoras([])).toEqual([]);
  });

  it('las 144 horas del día quedan todas repartidas', () => {
    const todas = Array.from({ length: 144 }, (_, i) => {
      const min = i * 10;
      return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
    });
    const grupos = agruparHoras(todas);
    expect(grupos.map((g) => g.horas.length)).toEqual([36, 36, 48, 24]);
    expect(grupos.flatMap((g) => g.horas)).toEqual(todas);
  });
});

describe('formatearDuracion', () => {
  it('combina horas y minutos', () => {
    expect(formatearDuracion(30)).toBe('30 min');
    expect(formatearDuracion(60)).toBe('1 h');
    expect(formatearDuracion(90)).toBe('1 h 30 min');
    expect(formatearDuracion(150)).toBe('2 h 30 min');
    expect(formatearDuracion(1440)).toBe('24 h');
  });
});

describe('sinInicioHoy', () => {
  const a = (h: number, m: number, s = 0) => new Date(2027, 2, 15, h, m, s);

  it('a las 17:50 aún queda el inicio de las 23:50', () => {
    expect(sinInicioHoy(a(17, 50))).toBe(false);
  });

  it('a las 17:51 ya no queda ninguno', () => {
    expect(sinInicioHoy(a(17, 51))).toBe(true);
  });

  it('17:50 con segundos ya no admite las 23:50', () => {
    expect(sinInicioHoy(a(17, 50, 30))).toBe(true);
  });

  it('de madrugada y por la mañana sí quedan inicios', () => {
    expect(sinInicioHoy(a(0, 0))).toBe(false);
    expect(sinInicioHoy(a(9, 30))).toBe(false);
  });

  it('por la noche no quedan', () => {
    expect(sinInicioHoy(a(23, 59))).toBe(true);
  });
});
