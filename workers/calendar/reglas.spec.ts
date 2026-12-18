import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  MS_ANTELACION,
  MS_DURACION_MAXIMA,
  MS_DURACION_MINIMA,
  MS_PASO,
  MS_SEPARACION,
  REGLAS,
} from './reglas.ts';

describe('REGLAS', () => {
  it('tiene los valores de negocio', () => {
    assert.equal(REGLAS.duracionMinimaMin, 30);
    assert.equal(REGLAS.pasoMin, 10);
    assert.equal(REGLAS.duracionMaximaMin, 1440);
    assert.equal(REGLAS.margenMin, 60);
    assert.equal(REGLAS.transporteMin, 30);
    assert.equal(REGLAS.antelacionMin, 360);
    assert.equal(REGLAS.mesesFuturos, 12);
  });

  it('la separación es el margen más el transporte', () => {
    assert.equal(REGLAS.separacionMin, REGLAS.margenMin + REGLAS.transporteMin);
    assert.equal(REGLAS.separacionMin, 90);
  });

  it('los valores en ms derivan de los de minutos', () => {
    assert.equal(MS_DURACION_MINIMA, 30 * 60_000);
    assert.equal(MS_PASO, 10 * 60_000);
    assert.equal(MS_DURACION_MAXIMA, 1440 * 60_000);
    assert.equal(MS_SEPARACION, 90 * 60_000);
    assert.equal(MS_ANTELACION, 360 * 60_000);
  });
});

describe('paridad con las reglas del cliente', () => {
  const leer = (ruta: string) => readFileSync(new URL(ruta, import.meta.url), 'utf-8');
  const numero = (texto: string, clave: string): number => {
    const coincidencia = new RegExp(String.raw`\b${clave}:\s*(\d+)`).exec(texto);
    assert.ok(coincidencia, `falta ${clave}`);
    return Number(coincidencia[1]);
  };

  it('REGLAS_CLIENTE copia los valores de REGLAS', () => {
    const cliente = leer('../../src/app/core/config/disponibilidad.reglas.ts');
    for (const clave of [
      'pasoMin',
      'duracionMinimaMin',
      'duracionMaximaMin',
      'antelacionMin',
    ] as const) {
      assert.equal(numero(cliente, clave), REGLAS[clave], clave);
    }
  });

  it('los meses futuros de la configuración del cliente coinciden', () => {
    const config = leer('../../src/app/core/config/disponibilidad.config.ts');
    assert.equal(numero(config, 'mesesFuturos'), REGLAS.mesesFuturos);
    const desarrollo = leer('../../src/app/core/config/disponibilidad.config.desarrollo.ts');
    assert.equal(numero(desarrollo, 'mesesFuturos'), REGLAS.mesesFuturos);
  });

  it('el test detecta un valor distinto', () => {
    const modificado = leer('../../src/app/core/config/disponibilidad.reglas.ts').replace(
      /pasoMin: 10/,
      'pasoMin: 15',
    );
    assert.notEqual(numero(modificado, 'pasoMin'), REGLAS.pasoMin);
  });
});
