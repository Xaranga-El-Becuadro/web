import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SEO_CONFIG, type EntornoSeo } from '../../src/app/core/config/seo.config.ts';
import { aplicar } from './aplicar.ts';

const RAIZ = resolve(import.meta.dirname, '../..');
const BASE = join(RAIZ, 'dist/seo-check');

function cuenta(texto: string, patron: RegExp): number {
  return texto.match(patron)?.length ?? 0;
}

function leer(dir: string, fichero: string): string | null {
  const ruta = join(dir, fichero);
  return existsSync(ruta) ? readFileSync(ruta, 'utf-8') : null;
}

/** Verifica el HTML, robots.txt, sitemap.xml y _headers de un entorno ya aplicado. */
export function comprobarEntorno(entorno: EntornoSeo, dir: string): string[] {
  const errores: string[] = [];
  const falla = (mensaje: string) => errores.push(`[${entorno}] ${mensaje}`);
  const { indexar, url } = SEO_CONFIG.entornos[entorno];
  const html = leer(dir, 'index.html');
  if (html === null) return [`[${entorno}] no existe index.html`];

  // HTML
  for (const [nombre, patron] of [
    ['title', /<title>/g],
    ['description', /<meta name="description"/g],
    ['canonical', /<link rel="canonical"/g],
    ['robots', /<meta name="robots"/g],
  ] as const) {
    const total = cuenta(html, patron);
    if (total !== 1) falla(`hay ${total} etiquetas ${nombre}, debe haber 1`);
  }
  if (!/<html lang="es"/.test(html)) falla('falta lang="es" en <html>');
  if (html.includes('seo-marcador')) falla('queda el marcador seo-marcador');

  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1];
  const esperado = indexar ? 'index, follow' : 'noindex, nofollow';
  if (robots !== esperado) falla(`robots es "${robots}", debe ser "${esperado}"`);

  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (canonical !== `${url}/`) falla(`canonical es "${canonical}", debe ser "${url}/"`);

  const claves = [...html.matchAll(/<meta (?:name|property)="((?:og|twitter):[^"]+)"/g)].map(
    (m) => m[1],
  );
  for (const clave of new Set(claves)) {
    const total = claves.filter((c) => c === clave).length;
    // `og:locale:alternate` puede repetirse por diseño.
    if (total > 1 && clave !== 'og:locale:alternate') falla(`${clave} aparece ${total} veces`);
  }
  if (!claves.includes('og:title') || !claves.includes('twitter:card')) {
    falla('faltan etiquetas og:* o twitter:*');
  }
  for (const m of html.matchAll(
    /<meta (?:name|property)="(og:url|og:image|twitter:image)" content="([^"]*)"/g,
  )) {
    if (!m[2].startsWith('https://')) falla(`${m[1]} no es una URL absoluta: ${m[2]}`);
  }

  // JSON-LD
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  if (jsonLd === undefined) falla('falta el JSON-LD');
  else {
    try {
      const grafo = JSON.parse(jsonLd)['@graph'];
      if (!Array.isArray(grafo) || grafo.length === 0) falla('el JSON-LD no tiene @graph');
    } catch {
      falla('el JSON-LD no es JSON válido');
    }
  }

  // Archivos referenciados
  const referencias = [
    html.match(/<link rel="icon"[^>]*href="([^"]*)"/)?.[1],
    html.match(/<meta property="og:image" content="([^"]*)"/)?.[1],
  ];
  for (const referencia of referencias) {
    if (referencia === undefined) continue;
    const ruta = referencia.startsWith('http') ? new URL(referencia).pathname : referencia;
    if (!existsSync(join(dir, ruta))) falla(`no existe el archivo referenciado ${referencia}`);
  }

  const robotsTxt = leer(dir, 'robots.txt');
  const sitemap = leer(dir, 'sitemap.xml');
  const cabeceras = leer(dir, '_headers');
  if (robotsTxt === null) falla('no existe robots.txt');
  if (cabeceras === null) falla('no existe _headers');

  if (indexar) {
    const entornoDev = /dev\.|workers\.dev|localhost/;
    for (const [nombre, contenido] of [
      ['index.html', html],
      ['robots.txt', robotsTxt],
      ['sitemap.xml', sitemap],
    ] as const) {
      if (contenido !== null && entornoDev.test(contenido)) {
        falla(`${nombre} menciona dev., workers.dev o localhost`);
      }
    }
    if (sitemap === null) falla('no existe sitemap.xml');
    else {
      const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
      if (!sitemap.includes('<urlset') || locs.length === 0) falla('sitemap.xml no es válido');
      for (const loc of locs) {
        if (!loc.startsWith(`${url}/`) || loc.includes('#'))
          falla(`URL no válida en sitemap: ${loc}`);
      }
    }
    if (robotsTxt !== null && !robotsTxt.includes(`Sitemap: ${url}/sitemap.xml`)) {
      falla('robots.txt no cita el sitemap');
    }
  } else {
    if (sitemap !== null) falla('desarrollo no debe tener sitemap.xml');
    if (cabeceras !== null && !/X-Robots-Tag: noindex, nofollow/.test(cabeceras)) {
      falla('falta X-Robots-Tag en _headers');
    }
    if (robotsTxt !== null && /Disallow:\s*\/\s*$/m.test(robotsTxt)) {
      falla('robots.txt bloquea todo con Disallow: /');
    }
  }
  return errores;
}

function compilar(): void {
  const ng = join(RAIZ, 'node_modules/@angular/cli/bin/ng.js');
  const resultado = spawnSync(
    process.execPath,
    [ng, 'build', `--output-path=${join(BASE, 'base')}`],
    { cwd: RAIZ, stdio: 'inherit' },
  );
  if (resultado.status !== 0) throw new Error('Falló ng build.');
}

if (import.meta.main) {
  try {
    rmSync(BASE, { recursive: true, force: true });
    compilar();
    const errores: string[] = [];
    for (const entorno of Object.keys(SEO_CONFIG.entornos) as EntornoSeo[]) {
      const salida = join(BASE, entorno);
      cpSync(join(BASE, 'base/browser'), salida, { recursive: true });
      aplicar({ entorno, salida });
      errores.push(...comprobarEntorno(entorno, salida));
    }
    if (errores.length > 0) {
      console.error(errores.join('\n'));
      process.exit(1);
    }
    console.log('SEO comprobado en desarrollo y producción.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
