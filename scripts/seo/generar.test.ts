import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SEO_CONFIG } from '../../src/app/core/config/seo.config.ts';
import {
  bloqueHead,
  cabeceras,
  jsonLd,
  robotsTxt,
  sitemapXml,
  type EntradaGenerador,
} from './generar.ts';

const TEXTOS = {
  seo: {
    titulo: 'Título "de" prueba | Xaranga',
    descripcion: 'Descripción de prueba & más',
    imagenAlt: 'Texto alternativo',
  },
};
const REDES = [
  { id: 'instagram', url: 'https://www.instagram.com/xarangaelbecuadro/' },
  { id: 'facebook', url: '' },
];

function entrada(entorno: EntradaGenerador['entorno'], imagenExiste = false): EntradaGenerador {
  return { entorno, config: SEO_CONFIG, textos: TEXTOS, redes: REDES, imagenExiste };
}

function cuenta(texto: string, patron: RegExp): number {
  return texto.match(patron)?.length ?? 0;
}

describe('desarrollo', () => {
  const e = entrada('desarrollo');
  const head = bloqueHead(e);

  it('no se indexa', () => {
    assert.match(head, /<meta name="robots" content="noindex, nofollow" \/>/);
    assert.doesNotMatch(head, /index, follow/);
    assert.match(head, /<link rel="canonical" href="https:\/\/dev\.xarangaelbecuadro\.com\/" \/>/);
  });

  it('no genera sitemap y robots.txt no lo cita ni bloquea', () => {
    assert.equal(sitemapXml(e), null);
    assert.doesNotMatch(robotsTxt(e), /Sitemap/);
    assert.match(robotsTxt(e), /^User-agent: \*\nAllow: \/\n/);
    assert.doesNotMatch(robotsTxt(e), /Disallow/);
  });

  it('envía X-Robots-Tag', () => {
    assert.ok(cabeceras(e).startsWith('/*\n  X-Robots-Tag: noindex, nofollow\n'));
    assert.match(cabeceras(e), /\/images\/\*\n  Cache-Control: public, max-age=604800/);
    assert.match(cabeceras(e), /\/fonts\/\*\n  Cache-Control: public, max-age=604800/);
  });
});

describe('producción', () => {
  const e = entrada('produccion');
  const head = bloqueHead(e);

  it('se indexa y tiene canonical', () => {
    assert.match(head, /<meta name="robots" content="index, follow" \/>/);
    assert.match(head, /<link rel="canonical" href="https:\/\/xarangaelbecuadro\.com\/" \/>/);
  });

  it('el sitemap tiene una URL absoluta y robots.txt lo cita', () => {
    const sitemap = sitemapXml(e);
    assert.ok(sitemap);
    assert.equal(cuenta(sitemap, /<loc>/g), 1);
    assert.match(sitemap, /<loc>https:\/\/xarangaelbecuadro\.com\/<\/loc>/);
    assert.doesNotMatch(sitemap, /#/);
    assert.match(robotsTxt(e), /Sitemap: https:\/\/xarangaelbecuadro\.com\/sitemap\.xml/);
  });

  it('marca noindex lo servido por workers.dev', () => {
    assert.ok(cabeceras(e).startsWith('https://*.workers.dev/*\n  X-Robots-Tag: noindex\n'));
    assert.match(cabeceras(e), /\/images\/\*\n  Cache-Control: public, max-age=604800/);
  });

  it('no menciona el entorno de desarrollo', () => {
    assert.doesNotMatch(head, /dev\.|workers\.dev|localhost/);
  });
});

describe('imagen social', () => {
  it('sin imagen no hay og:image y la tarjeta es summary', () => {
    const head = bloqueHead(entrada('produccion', false));

    assert.doesNotMatch(head, /og:image|twitter:image/);
    assert.match(head, /name="twitter:card" content="summary"/);
  });

  it('con imagen salen las cinco etiquetas y la tarjeta grande', () => {
    const head = bloqueHead(entrada('produccion', true));

    for (const etiqueta of [
      'property="og:image"',
      'property="og:image:alt"',
      'property="og:image:width"',
      'property="og:image:height"',
      'name="twitter:image"',
    ]) {
      assert.ok(head.includes(etiqueta), etiqueta);
    }
    assert.match(head, /name="twitter:image:alt"/);
    assert.match(head, /name="twitter:card" content="summary_large_image"/);
    assert.match(head, /content="https:\/\/xarangaelbecuadro\.com\/images\/seo\/og-image\.jpg"/);
  });
});

describe('bloque head', () => {
  const head = bloqueHead(entrada('produccion', true));

  it('escapa los caracteres especiales de los atributos', () => {
    assert.match(head, /<title>Título &quot;de&quot; prueba \| Xaranga<\/title>/);
    assert.match(head, /content="Descripción de prueba &amp; más"/);
  });

  it('no repite ninguna etiqueta', () => {
    assert.equal(cuenta(head, /<title>/g), 1);
    assert.equal(cuenta(head, /name="description"/g), 1);
    assert.equal(cuenta(head, /name="robots"/g), 1);
    assert.equal(cuenta(head, /rel="canonical"/g), 1);
    assert.equal(cuenta(head, /property="og:title"/g), 1);
  });

  it('todas las URLs son absolutas salvo el favicon', () => {
    const urls = [...head.matchAll(/(?:href|content)="(https?:[^"]+)"/g)].map((m) => m[1]);
    const rutasRelativas = [...head.matchAll(/(?:href|content)="(\/[^"]*)"/g)].map((m) => m[1]);

    assert.ok(urls.length > 0);
    assert.deepEqual(rutasRelativas, ['/favicon.ico']);
  });
});

describe('JSON-LD', () => {
  const texto = jsonLd(entrada('produccion', false));
  const datos = JSON.parse(texto);

  it('parsea y tiene MusicGroup y WebSite en un @graph', () => {
    const tipos = datos['@graph'].map((nodo: { '@type': string }) => nodo['@type']);

    assert.deepEqual(tipos, ['MusicGroup', 'WebSite']);
  });

  it('solo incluye datos reales', () => {
    assert.doesNotMatch(texto, /telephone|genre|VideoObject|LocalBusiness|"logo"/);
    assert.deepEqual(datos['@graph'][0].sameAs, ['https://www.instagram.com/xarangaelbecuadro/']);
    assert.equal(datos['@graph'][0].image, undefined);
  });

  it('el sitio apunta al grupo', () => {
    assert.deepEqual(datos['@graph'][1].publisher, { '@id': datos['@graph'][0]['@id'] });
  });

  it('no puede cerrar la etiqueta script', () => {
    const peligroso = jsonLd({
      ...entrada('produccion'),
      textos: { seo: { ...TEXTOS.seo, descripcion: '</script><b>' } },
    });

    assert.doesNotMatch(peligroso, /<\/script>/);
    assert.equal(JSON.parse(peligroso)['@graph'][0].description, '</script><b>');
  });

  it('con imagen la añade al grupo', () => {
    const conImagen = JSON.parse(jsonLd(entrada('produccion', true)));

    assert.equal(
      conImagen['@graph'][0].image,
      'https://xarangaelbecuadro.com/images/seo/og-image.jpg',
    );
  });
});
