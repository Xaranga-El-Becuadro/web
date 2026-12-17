// Sin imports: lo leen Angular y los scripts de compilación (Node ejecuta TypeScript).
export const SEO_CONFIG = {
  nombre: 'Xaranga El Becuadro',
  localidad: 'Silla',
  provincia: 'Valencia',
  pais: 'España',
  codigoPais: 'ES',
  entornos: {
    desarrollo: { url: 'https://dev.xarangaelbecuadro.com', indexar: false },
    produccion: { url: 'https://xarangaelbecuadro.com', indexar: true },
  },
  /** Rutas que entran en el sitemap. */
  paginasIndexables: ['/'],
  idiomaPredeterminado: 'es',
  idiomas: {
    es: { ogLocale: 'es_ES' },
    ca: { ogLocale: 'ca_ES' },
  },
  imagenSocial: { ruta: '/images/seo/og-image.jpg', ancho: 1200, alto: 630 },
  colorTema: '#111111',
} as const satisfies {
  nombre: string;
  localidad: string;
  provincia: string;
  pais: string;
  codigoPais: string;
  entornos: Record<string, { url: string; indexar: boolean }>;
  paginasIndexables: readonly string[];
  idiomaPredeterminado: string;
  idiomas: Record<string, { ogLocale: string }>;
  imagenSocial: { ruta: string; ancho: number; alto: number };
  colorTema: string;
};

export type EntornoSeo = keyof typeof SEO_CONFIG.entornos;
