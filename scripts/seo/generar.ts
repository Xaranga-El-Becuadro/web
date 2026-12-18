import type { EntornoSeo, SEO_CONFIG } from '../../src/app/core/config/seo.config.ts';

export interface RedSeo {
  readonly id: string;
  readonly url: string;
}

export interface TextosSeo {
  readonly seo: {
    readonly titulo: string;
    readonly descripcion: string;
    readonly imagenAlt: string;
  };
}

export interface EntradaGenerador {
  readonly entorno: EntornoSeo;
  readonly config: typeof SEO_CONFIG;
  readonly textos: TextosSeo;
  readonly redes: readonly RedSeo[];
  readonly imagenExiste: boolean;
}

const FAVICON = '/favicon.ico';

function escapar(valor: string): string {
  return valor
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function absoluta(ruta: string, base: string): string {
  return new URL(ruta, base).href;
}

function datosEntorno({ entorno, config }: EntradaGenerador) {
  return config.entornos[entorno];
}

export function robots(entrada: EntradaGenerador): string {
  return datosEntorno(entrada).indexar ? 'index, follow' : 'noindex, nofollow';
}

export function jsonLd(entrada: EntradaGenerador): string {
  const { config, textos, redes, imagenExiste } = entrada;
  const { url } = datosEntorno(entrada);
  const raiz = absoluta('/', url);
  const idGrupo = `${raiz}#grupo`;
  const idWeb = `${raiz}#web`;
  const idiomas = Object.keys(config.idiomas);
  const sameAs = redes.filter((red) => red.url !== '').map((red) => red.url);

  const grupo: Record<string, unknown> = {
    '@type': 'MusicGroup',
    '@id': idGrupo,
    name: config.nombre,
    description: textos.seo.descripcion,
    url: raiz,
    foundingLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: config.localidad,
        addressRegion: config.provincia,
        addressCountry: config.codigoPais,
      },
    },
  };
  if (sameAs.length > 0) grupo['sameAs'] = sameAs;
  if (imagenExiste) grupo['image'] = absoluta(config.imagenSocial.ruta, url);

  const grafo = {
    '@context': 'https://schema.org',
    '@graph': [
      grupo,
      {
        '@type': 'WebSite',
        '@id': idWeb,
        name: config.nombre,
        url: raiz,
        inLanguage: idiomas,
        publisher: { '@id': idGrupo },
      },
    ],
  };
  // `<` escapado para que el JSON no pueda cerrar la etiqueta `script`.
  return JSON.stringify(grafo).replaceAll('<', '\\u003c');
}

export function bloqueHead(entrada: EntradaGenerador): string {
  const { config, textos, imagenExiste } = entrada;
  const { url } = datosEntorno(entrada);
  const raiz = absoluta('/', url);
  const { titulo, descripcion, imagenAlt } = textos.seo;
  const predeterminado = config.idiomaPredeterminado as keyof typeof config.idiomas;
  const alternativos = Object.entries(config.idiomas)
    .filter(([codigo]) => codigo !== predeterminado)
    .map(([, idioma]) => idioma.ogLocale);

  const nombre = (n: string, c: string) => `<meta name="${n}" content="${escapar(c)}" />`;
  const propiedad = (p: string, c: string) => `<meta property="${p}" content="${escapar(c)}" />`;

  const lineas = [
    `<title>${escapar(titulo)}</title>`,
    nombre('description', descripcion),
    nombre('robots', robots(entrada)),
    `<link rel="canonical" href="${escapar(raiz)}" />`,
    nombre('theme-color', config.colorTema),
    `<link rel="icon" type="image/x-icon" href="${FAVICON}" />`,
    propiedad('og:type', 'website'),
    propiedad('og:site_name', config.nombre),
    propiedad('og:title', titulo),
    propiedad('og:description', descripcion),
    propiedad('og:url', raiz),
    propiedad('og:locale', config.idiomas[predeterminado].ogLocale),
    ...alternativos.map((locale) => propiedad('og:locale:alternate', locale)),
  ];

  if (imagenExiste) {
    const { ruta, ancho, alto } = config.imagenSocial;
    lineas.push(
      propiedad('og:image', absoluta(ruta, url)),
      propiedad('og:image:alt', imagenAlt),
      propiedad('og:image:width', String(ancho)),
      propiedad('og:image:height', String(alto)),
    );
  }

  lineas.push(
    nombre('twitter:card', imagenExiste ? 'summary_large_image' : 'summary'),
    nombre('twitter:title', titulo),
    nombre('twitter:description', descripcion),
  );
  if (imagenExiste) {
    lineas.push(
      nombre('twitter:image', absoluta(config.imagenSocial.ruta, url)),
      nombre('twitter:image:alt', imagenAlt),
    );
  }

  lineas.push(`<script type="application/ld+json">${jsonLd(entrada)}</script>`);
  return lineas
    .map((linea) => `    ${linea}`)
    .join('\n')
    .trimStart();
}

export function robotsTxt(entrada: EntradaGenerador): string {
  const lineas = ['User-agent: *', 'Allow: /'];
  if (datosEntorno(entrada).indexar) {
    lineas.push('', `Sitemap: ${absoluta('/sitemap.xml', datosEntorno(entrada).url)}`);
  }
  return `${lineas.join('\n')}\n`;
}

/** `null` cuando el entorno no se indexa: no hay sitemap. */
export function sitemapXml(entrada: EntradaGenerador): string | null {
  const { url, indexar } = datosEntorno(entrada);
  if (!indexar) return null;
  const urls = entrada.config.paginasIndexables.map(
    (pagina) => `  <url>\n    <loc>${escapar(absoluta(pagina, url))}</loc>\n  </url>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

/** Imágenes y fuentes no llevan hash en el nombre: una semana de caché y revalidación en segundo plano. */
const CACHE_ESTATICOS =
  '\n/images/*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=86400\n' +
  '\n/fonts/*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=86400\n';

export function cabeceras(entrada: EntradaGenerador): string {
  const robots = datosEntorno(entrada).indexar
    ? 'https://*.workers.dev/*\n  X-Robots-Tag: noindex\n'
    : '/*\n  X-Robots-Tag: noindex, nofollow\n';
  return robots + CACHE_ESTATICOS;
}
