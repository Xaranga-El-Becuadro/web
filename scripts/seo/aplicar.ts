import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { REDES_SOCIALES } from '../../src/app/core/config/redes-sociales.config.ts';
import { SEO_CONFIG, type EntornoSeo } from '../../src/app/core/config/seo.config.ts';
import {
  bloqueHead,
  cabeceras,
  robotsTxt,
  sitemapXml,
  type EntradaGenerador,
  type TextosSeo,
} from './generar.ts';

const RAIZ = resolve(import.meta.dirname, '../..');
const SALIDA_PREDETERMINADA = 'dist/web/browser';
const MARCADOR = /<meta\s+name=["']?seo-marcador["']?\s*\/?>/;
const TOKEN = '@@SEO@@';

// Etiquetas que el bloque generado vuelve a escribir: se borran las que traiga el HTML compilado.
const ETIQUETAS_SEO = [
  /<title>[\s\S]*?<\/title>/g,
  /<meta\s+name=["']?(?:description|robots|theme-color|twitter:[a-z:]+)["']?[^>]*>/g,
  /<meta\s+property=["']?og:[a-z:]+["']?[^>]*>/g,
  /<link\s+rel=["']?(?:canonical|icon)["']?[^>]*>/g,
  /<script\s+type=["']?application\/ld\+json["']?[^>]*>[\s\S]*?<\/script>/g,
];

export interface OpcionesAplicar {
  readonly entorno: string;
  readonly salida: string;
  readonly textos?: TextosSeo;
}

export function esEntorno(valor: string): valor is EntornoSeo {
  return Object.hasOwn(SEO_CONFIG.entornos, valor);
}

function leerTextos(): TextosSeo {
  return JSON.parse(readFileSync(join(RAIZ, 'public/i18n/es.json'), 'utf-8')) as TextosSeo;
}

export function aplicar({ entorno, salida, textos = leerTextos() }: OpcionesAplicar): void {
  if (!esEntorno(entorno)) {
    throw new Error(
      `Entorno desconocido: "${entorno}". Los válidos son ${Object.keys(SEO_CONFIG.entornos).join(', ')}.`,
    );
  }
  const rutaHtml = join(salida, 'index.html');
  if (!existsSync(rutaHtml)) throw new Error(`No existe ${rutaHtml}: compila antes con ng build.`);
  const html = readFileSync(rutaHtml, 'utf-8');
  if (!MARCADOR.test(html)) {
    throw new Error(`Falta <meta name="seo-marcador"> en ${rutaHtml}.`);
  }

  const entrada: EntradaGenerador = {
    entorno,
    config: SEO_CONFIG,
    textos,
    redes: REDES_SOCIALES,
    imagenExiste: existsSync(join(salida, SEO_CONFIG.imagenSocial.ruta)),
  };

  let resultado = html.replace(MARCADOR, TOKEN);
  for (const etiqueta of ETIQUETAS_SEO) resultado = resultado.replace(etiqueta, '');
  resultado = resultado.replace(TOKEN, () => bloqueHead(entrada));

  writeFileSync(rutaHtml, resultado);
  writeFileSync(join(salida, 'robots.txt'), robotsTxt(entrada));
  writeFileSync(join(salida, '_headers'), cabeceras(entrada));
  const sitemap = sitemapXml(entrada);
  const rutaSitemap = join(salida, 'sitemap.xml');
  if (sitemap === null) rmSync(rutaSitemap, { force: true });
  else writeFileSync(rutaSitemap, sitemap);
}

function argumento(nombre: string): string | undefined {
  const prefijo = `--${nombre}=`;
  return process.argv.find((arg) => arg.startsWith(prefijo))?.slice(prefijo.length);
}

if (import.meta.main) {
  const entorno = argumento('entorno');
  if (!entorno) {
    console.error('Falta --entorno=<desarrollo|produccion>.');
    process.exit(1);
  }
  try {
    aplicar({ entorno, salida: resolve(RAIZ, argumento('salida') ?? SALIDA_PREDETERMINADA) });
    console.log(`SEO aplicado: entorno ${entorno}.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
