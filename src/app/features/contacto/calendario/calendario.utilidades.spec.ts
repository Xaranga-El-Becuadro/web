import {
  cambiarMes,
  construirCuadricula,
  diaDeLaSemana,
  diasEnMes,
  esFechaValida,
  limitesMeses,
  mesEnLimites,
  moverFoco,
  puedeAvanzar,
  puedeRetroceder,
  sumarDias,
  ultimoDia,
} from './calendario.utilidades';

// Ventana de 2027-03 a 2028-03 (hoy: 15 de marzo de 2027).
const LIMITES = limitesMeses('2027-03-15', 12);

function aplanar(mes: string): string[] {
  return construirCuadricula(mes)
    .flat()
    .filter((d): d is string => d !== null);
}

describe('diasEnMes y ultimoDia', () => {
  it('28, 29, 30 y 31 días', () => {
    expect(diasEnMes('2027-02')).toBe(28);
    expect(diasEnMes('2028-02')).toBe(29);
    expect(diasEnMes('2100-02')).toBe(28);
    expect(diasEnMes('2000-02')).toBe(29);
    expect(diasEnMes('2027-04')).toBe(30);
    expect(diasEnMes('2027-01')).toBe(31);
  });

  it('ultimoDia', () => {
    expect(ultimoDia('2028-02')).toBe('2028-02-29');
    expect(ultimoDia('2027-12')).toBe('2027-12-31');
  });
});

describe('sumarDias y diaDeLaSemana', () => {
  it('sumarDias cruza mes y año, también hacia atrás', () => {
    expect(sumarDias('2027-12-31', 1)).toBe('2028-01-01');
    expect(sumarDias('2028-01-01', -1)).toBe('2027-12-31');
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(sumarDias('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('sumarDias no se desfasa con los cambios de hora', () => {
    expect(sumarDias('2027-03-27', 1)).toBe('2027-03-28');
    expect(sumarDias('2027-03-28', 1)).toBe('2027-03-29');
    expect(sumarDias('2027-10-30', 2)).toBe('2027-11-01');
  });

  it('la semana empieza en lunes', () => {
    expect(diaDeLaSemana('2027-03-15')).toBe(0); // lunes
    expect(diaDeLaSemana('2027-03-21')).toBe(6); // domingo
    expect(diaDeLaSemana('2027-03-20')).toBe(5); // sábado
  });
});

describe('construirCuadricula', () => {
  it('siempre 6 semanas de 7 días', () => {
    for (const mes of ['2027-02', '2027-03', '2027-05', '2028-02', '2027-08']) {
      const cuadricula = construirCuadricula(mes);
      expect(cuadricula).toHaveLength(6);
      expect(cuadricula.every((semana) => semana.length === 7)).toBe(true);
    }
  });

  it('contiene todos los días del mes en orden, sin repetir y sin días de otros meses', () => {
    for (const mes of ['2027-02', '2028-02', '2027-04', '2027-05']) {
      const dias = aplanar(mes);
      expect(dias).toHaveLength(diasEnMes(mes));
      expect(dias[0]).toBe(`${mes}-01`);
      expect(dias.at(-1)).toBe(ultimoDia(mes));
      expect([...dias].sort()).toEqual(dias);
      expect(dias.every((d) => d.startsWith(mes))).toBe(true);
    }
  });

  it('mes que empieza en lunes: el día 1 es la primera celda', () => {
    // Febrero de 2027 empieza en lunes.
    expect(diaDeLaSemana('2027-02-01')).toBe(0);
    expect(construirCuadricula('2027-02')[0][0]).toBe('2027-02-01');
  });

  it('mes que empieza en domingo: seis huecos antes del día 1', () => {
    // Agosto de 2027 empieza en domingo.
    expect(diaDeLaSemana('2027-08-01')).toBe(6);
    const primera = construirCuadricula('2027-08')[0];
    expect(primera.slice(0, 6)).toEqual([null, null, null, null, null, null]);
    expect(primera[6]).toBe('2027-08-01');
  });

  it('cada día cae en la columna de su día de la semana', () => {
    for (const semana of construirCuadricula('2028-02')) {
      semana.forEach((dia, columna) => {
        if (dia) {
          expect(diaDeLaSemana(dia)).toBe(columna);
        }
      });
    }
  });

  it('febrero de 2027 (28 días y empieza en lunes) deja dos semanas vacías', () => {
    const cuadricula = construirCuadricula('2027-02');
    expect(cuadricula[4].every((d) => d === null)).toBe(true);
    expect(cuadricula[5].every((d) => d === null)).toBe(true);
  });

  it('un mes de 31 días que empieza en sábado llena seis semanas', () => {
    // Mayo de 2027 empieza en sábado.
    expect(diaDeLaSemana('2027-05-01')).toBe(5);
    const cuadricula = construirCuadricula('2027-05');
    expect(cuadricula[5].some((d) => d !== null)).toBe(true);
    expect(cuadricula[5][0]).toBe('2027-05-31');
  });
});

describe('límites de meses', () => {
  it('van del mes actual a 12 meses después', () => {
    expect(LIMITES).toEqual({ desde: '2027-03', hasta: '2028-03' });
  });

  it('cruzan el cambio de año', () => {
    expect(limitesMeses('2027-11-30', 12)).toEqual({ desde: '2027-11', hasta: '2028-11' });
    expect(limitesMeses('2027-12-01', 1)).toEqual({ desde: '2027-12', hasta: '2028-01' });
  });

  it('mesEnLimites incluye los dos extremos', () => {
    expect(mesEnLimites('2027-03', LIMITES)).toBe(true);
    expect(mesEnLimites('2028-03', LIMITES)).toBe(true);
    expect(mesEnLimites('2027-02', LIMITES)).toBe(false);
    expect(mesEnLimites('2028-04', LIMITES)).toBe(false);
  });

  it('no se puede retroceder del mes actual ni avanzar del último', () => {
    expect(puedeRetroceder('2027-03', LIMITES)).toBe(false);
    expect(puedeRetroceder('2027-04', LIMITES)).toBe(true);
    expect(puedeAvanzar('2028-03', LIMITES)).toBe(false);
    expect(puedeAvanzar('2028-02', LIMITES)).toBe(true);
  });

  it('cambiarMes avanza, retrocede y se queda en los extremos', () => {
    expect(cambiarMes('2027-12', 1, LIMITES)).toBe('2028-01');
    expect(cambiarMes('2028-01', -1, LIMITES)).toBe('2027-12');
    expect(cambiarMes('2027-03', -1, LIMITES)).toBe('2027-03');
    expect(cambiarMes('2028-03', 1, LIMITES)).toBe('2028-03');
  });
});

describe('moverFoco', () => {
  it('flechas izquierda y derecha: un día, también entre meses y años', () => {
    expect(moverFoco('2027-04-10', 'ArrowLeft', LIMITES)).toBe('2027-04-09');
    expect(moverFoco('2027-04-10', 'ArrowRight', LIMITES)).toBe('2027-04-11');
    expect(moverFoco('2027-04-30', 'ArrowRight', LIMITES)).toBe('2027-05-01');
    expect(moverFoco('2027-12-31', 'ArrowRight', LIMITES)).toBe('2028-01-01');
    expect(moverFoco('2028-01-01', 'ArrowLeft', LIMITES)).toBe('2027-12-31');
  });

  it('flechas arriba y abajo: una semana', () => {
    expect(moverFoco('2027-04-10', 'ArrowUp', LIMITES)).toBe('2027-04-03');
    expect(moverFoco('2027-04-10', 'ArrowDown', LIMITES)).toBe('2027-04-17');
    expect(moverFoco('2027-04-28', 'ArrowDown', LIMITES)).toBe('2027-05-05');
  });

  it('Inicio y Fin: lunes y domingo de la semana', () => {
    // 2027-04-08 es jueves; su semana va del 5 al 11.
    expect(moverFoco('2027-04-08', 'Home', LIMITES)).toBe('2027-04-05');
    expect(moverFoco('2027-04-08', 'End', LIMITES)).toBe('2027-04-11');
  });

  it('Inicio y Fin desde el propio lunes o domingo no se mueven', () => {
    expect(moverFoco('2027-04-05', 'Home', LIMITES)).toBe('2027-04-05');
    expect(moverFoco('2027-04-11', 'End', LIMITES)).toBe('2027-04-11');
  });

  it('RePág y AvPág: mismo día del mes anterior y siguiente', () => {
    expect(moverFoco('2027-05-15', 'PageUp', LIMITES)).toBe('2027-04-15');
    expect(moverFoco('2027-05-15', 'PageDown', LIMITES)).toBe('2027-06-15');
    expect(moverFoco('2027-12-15', 'PageDown', LIMITES)).toBe('2028-01-15');
  });

  it('el día 31 pasa al último día de un mes más corto', () => {
    expect(moverFoco('2027-05-31', 'PageUp', LIMITES)).toBe('2027-04-30');
    expect(moverFoco('2027-01-31', 'PageDown', limitesMeses('2027-01-01', 12))).toBe('2027-02-28');
    expect(moverFoco('2028-01-31', 'PageDown', LIMITES)).toBe('2028-02-29');
  });

  it('no sale de la ventana por el principio', () => {
    expect(moverFoco('2027-03-01', 'ArrowLeft', LIMITES)).toBe('2027-03-01');
    expect(moverFoco('2027-03-05', 'ArrowUp', LIMITES)).toBe('2027-03-01');
    expect(moverFoco('2027-03-20', 'PageUp', LIMITES)).toBe('2027-03-01');
  });

  it('no sale de la ventana por el final', () => {
    expect(moverFoco('2028-03-31', 'ArrowRight', LIMITES)).toBe('2028-03-31');
    expect(moverFoco('2028-03-28', 'ArrowDown', LIMITES)).toBe('2028-03-31');
    expect(moverFoco('2028-03-10', 'PageDown', LIMITES)).toBe('2028-03-31');
  });

  it('otras teclas no navegan', () => {
    for (const tecla of ['Enter', ' ', 'Tab', 'a', 'Escape']) {
      expect(moverFoco('2027-04-10', tecla, LIMITES)).toBeNull();
    }
  });
});

describe('esFechaValida', () => {
  it('acepta fechas reales, bisiestos incluidos', () => {
    expect(esFechaValida('2028-02-29')).toBe(true);
    expect(esFechaValida('2027-12-31')).toBe(true);
  });

  it('rechaza fechas inexistentes o mal formadas', () => {
    for (const fecha of [
      '2027-02-29',
      '2027-13-01',
      '2027-04-31',
      '2027-4-1',
      '',
      'mañana',
      '2027-00-10',
    ]) {
      expect(esFechaValida(fecha)).toBe(false);
    }
  });
});
