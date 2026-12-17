import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { aplicar } from './aplicar.ts';

const SCRIPT = join(import.meta.dirname, 'aplicar.ts');
const TEXTOS = {
  seo: { titulo: 'Título nuevo', descripcion: 'Descripción nueva', imagenAlt: 'Alt' },
};
// Forma del HTML minificado de Angular: etiquetas SEO base más el marcador.
const HTML_BASE =
  '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Base</title>' +
  '<base href="/"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<meta name="description" content="Base"><meta name="robots" content="noindex, nofollow">' +
  '<meta name="theme-color" content="#111111"><meta name="seo-marcador">' +
  '<link rel="stylesheet" href="styles.css"></head><body><app-root></app-root></body></html>';

function cuenta(texto: string, patron: RegExp): number {
  return texto.match(patron)?.length ?? 0;
}

describe('aplicar', () => {
  let salida: string;

  beforeEach(() => {
    salida = mkdtempSync(join(tmpdir(), 'seo-'));
    writeFileSync(join(salida, 'index.html'), HTML_BASE);
  });

  afterEach(() => rmSync(salida, { recursive: true, force: true }));

  const html = () => readFileSync(join(salida, 'index.html'), 'utf-8');

  it('deja una sola etiqueta de cada tipo y conserva el resto del head', () => {
    aplicar({ entorno: 'produccion', salida, textos: TEXTOS });

    const resultado = html();
    assert.equal(cuenta(resultado, /<title>/g), 1);
    assert.equal(cuenta(resultado, /name="description"/g), 1);
    assert.equal(cuenta(resultado, /name="robots"/g), 1);
    assert.equal(cuenta(resultado, /name="theme-color"/g), 1);
    assert.ok(!resultado.includes('seo-marcador'));
    assert.ok(resultado.includes('<title>Título nuevo</title>'));
    assert.ok(resultado.includes('<base href="/">'));
    assert.ok(resultado.includes('<link rel="stylesheet" href="styles.css">'));
  });

  it('producción escribe robots con Sitemap, sitemap.xml y _headers', () => {
    aplicar({ entorno: 'produccion', salida, textos: TEXTOS });

    assert.match(html(), /content="index, follow"/);
    assert.match(readFileSync(join(salida, 'robots.txt'), 'utf-8'), /^Sitemap:|\nSitemap: /);
    assert.ok(existsSync(join(salida, 'sitemap.xml')));
    assert.match(readFileSync(join(salida, '_headers'), 'utf-8'), /workers\.dev/);
  });

  it('desarrollo borra un sitemap anterior y escribe noindex', () => {
    writeFileSync(join(salida, 'sitemap.xml'), 'anterior');

    aplicar({ entorno: 'desarrollo', salida, textos: TEXTOS });

    assert.match(html(), /content="noindex, nofollow"/);
    assert.ok(!existsSync(join(salida, 'sitemap.xml')));
    assert.doesNotMatch(readFileSync(join(salida, 'robots.txt'), 'utf-8'), /Sitemap/);
    assert.match(
      readFileSync(join(salida, '_headers'), 'utf-8'),
      /X-Robots-Tag: noindex, nofollow/,
    );
  });

  it('usa la imagen social solo si existe en la salida', () => {
    aplicar({ entorno: 'produccion', salida, textos: TEXTOS });
    assert.ok(!html().includes('og:image'));

    writeFileSync(join(salida, 'index.html'), HTML_BASE);
    mkdirSync(join(salida, 'images/seo'), { recursive: true });
    writeFileSync(join(salida, 'images/seo/og-image.jpg'), 'x');
    aplicar({ entorno: 'produccion', salida, textos: TEXTOS });
    assert.ok(html().includes('property="og:image"'));
  });

  it('falla si falta el marcador', () => {
    writeFileSync(join(salida, 'index.html'), HTML_BASE.replace('<meta name="seo-marcador">', ''));

    assert.throws(() => aplicar({ entorno: 'produccion', salida, textos: TEXTOS }), /marcador/);
  });

  it('falla con un entorno desconocido', () => {
    assert.throws(() => aplicar({ entorno: 'staging', salida, textos: TEXTOS }), /desconocido/);
  });
});

describe('línea de comandos', () => {
  const ejecutar = (...args: string[]) =>
    spawnSync(
      process.execPath,
      ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', SCRIPT, ...args],
      {
        encoding: 'utf-8',
      },
    );

  it('falla sin --entorno', () => {
    const resultado = ejecutar();

    assert.notEqual(resultado.status, 0);
    assert.match(resultado.stderr, /--entorno/);
  });

  it('falla con un entorno desconocido', () => {
    const salida = mkdtempSync(join(tmpdir(), 'seo-'));
    try {
      writeFileSync(join(salida, 'index.html'), HTML_BASE);
      const resultado = ejecutar('--entorno=staging', `--salida=${salida}`);

      assert.notEqual(resultado.status, 0);
      assert.match(resultado.stderr, /desconocido/);
    } finally {
      rmSync(salida, { recursive: true, force: true });
    }
  });

  it('aplica un entorno válido sobre la salida indicada', () => {
    const salida = mkdtempSync(join(tmpdir(), 'seo-'));
    try {
      writeFileSync(join(salida, 'index.html'), HTML_BASE);
      const resultado = ejecutar('--entorno=desarrollo', `--salida=${salida}`);

      assert.equal(resultado.status, 0, resultado.stderr);
      assert.match(readFileSync(join(salida, 'index.html'), 'utf-8'), /noindex, nofollow/);
    } finally {
      rmSync(salida, { recursive: true, force: true });
    }
  });
});
