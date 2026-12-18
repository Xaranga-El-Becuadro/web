---
description: Configuración SEO única, metadatos por idioma, Open Graph y Twitter, JSON-LD, robots, sitemap y cabeceras por entorno, imagen social pendiente, límites del doble idioma y cómo se prueba
---

# SEO y metadatos

- La configuración vive en un solo fichero, `/src/app/core/config/seo.config.ts` (`SEO_CONFIG`): nombre, localidad, entornos (`desarrollo` en `https://dev.xarangaelbecuadro.com` sin indexar, `produccion` en `https://xarangaelbecuadro.com` indexable), `paginasIndexables`, idiomas con su `og:locale`, imagen social y `theme-color`. No importa nada, para que Angular y Node (que ejecuta TypeScript) lo lean. Cambiar el dominio o añadir una página al sitemap es editar ese fichero.
- Los rastreadores de redes y WhatsApp no ejecutan JavaScript, así que lo esencial sale escrito en el HTML de cada entorno durante la compilación. Decisión en ADR-31 de [ADR.md](ADR.md).
- `npm run build` genera el entorno de desarrollo (`noindex, nofollow`) y `npm run build:prod` el de producción (`index, follow`). Un descuido deja la web sin indexar, no indexada por error. Decisión en ADR-32 de [ADR.md](ADR.md).

## Qué escribe la compilación

- `/scripts/seo/aplicar.ts` lee `dist/web/browser/index.html`, sustituye `<meta name="seo-marcador">` (la minificación elimina los comentarios, por eso no es uno) por el bloque generado y borra antes las etiquetas SEO del HTML compilado. Falla si falta el marcador o si el entorno no existe; `--entorno` es obligatorio y `--salida` opcional.
- `/scripts/seo/generar.ts` reúne funciones puras (sin tocar el disco) para el bloque `<head>`, el JSON-LD, `robots.txt`, `sitemap.xml` y `_headers`.
- El bloque contiene `title`, `description`, `robots`, `canonical`, `theme-color`, el icono, `og:*`, `twitter:*` y un JSON-LD.
- `src/index.html` conserva un bloque base seguro (`noindex, nofollow`, un `title`, una `description` y el marcador): es lo que sirve `npm start` y lo que sale de `ng build` si no se ejecuta el script.
- `robots.txt` permite todo en ambos entornos y cita el sitemap solo en producción. Desarrollo no usa `Disallow: /`, porque impediría leer el `noindex`.
- `sitemap.xml` existe solo en producción: URLs absolutas de `paginasIndexables`, sin anclas ni `lastmod`.
- `_headers`: en desarrollo, `X-Robots-Tag: noindex, nofollow` para todo; en producción, `X-Robots-Tag: noindex` solo para `https://*.workers.dev/*`. En los dos entornos añade `Cache-Control: public, max-age=604800, stale-while-revalidate=86400` a `/images/*` y `/fonts/*` (ADR-40 de [ADR.md](ADR.md)).
- En desarrollo, el `noindex` convive con la autenticación: nada se sirve sin credenciales (ni `robots.txt`), y el Worker conserva el `X-Robots-Tag` de `_headers` y lo añade a sus denegaciones ([despliegue](despliegue.md)).

## Metadatos por idioma

- Los textos están en `public/i18n/es.json` y `ca.json`, claves `seo.titulo`, `seo.descripcion` y `seo.imagenAlt` ([internacionalización](i18n.md)). Son propuestas pendientes de validar por el responsable.
- El HTML inicial va siempre en castellano. `/src/app/core/seo/seo.ts` observa `Idioma.actual()` y, al cambiar, actualiza título y `description`, `og:title`, `og:description`, `twitter:title`, `twitter:description` y `og:locale` con `Meta.updateTag`, y `twitter:image:alt` si la etiqueta existe. No toca `robots`, `canonical` ni la imagen.
- Hay una sola URL para los dos idiomas, así que no hay `hreflang` y los rastreadores ven el castellano.

## Datos estructurados

- Un único `<script type="application/ld+json">` con `@graph`: un `MusicGroup` (nombre, descripción en castellano, lugar de fundación en Silla, Valencia, España, `sameAs` con las redes de `redes-sociales.config.ts` que tengan URL, e `image` si existe) y un `WebSite` (idiomas `es` y `ca`, y el grupo como `publisher`).
- Solo con datos reales: sin teléfono, `genre`, `logo`, `alternateName`, `VideoObject` ni `LocalBusiness`, que se añaden cuando haya datos validados.

## Imagen social

- La imagen es `/images/seo/og-image.jpg` (1200 × 630). Todavía no existe: el generador comprueba que el fichero esté en la salida, y sin él no escribe `og:image`, `twitter:image` ni `image` del JSON-LD y `twitter:card` es `summary`. Con la imagen la tarjeta es `summary_large_image`.
- Logo, favicon definitivo, `genre`, `alternateName` y `theme-color` corporativo están pendientes (el color vale `#111111`).

## Cómo se prueba

- `npm test -- --watch=false`: `seo.config.spec.ts` y `seo.spec.ts`.
- `npm run test:seo`: pruebas de `node:test` del generador y del script.
- `npm run seo:comprobar`: compila una vez en `dist/seo-check/` y verifica HTML, `robots.txt`, `sitemap.xml` y `_headers` de cada entorno (etiquetas únicas, URLs absolutas, JSON-LD válido, archivos referenciados, sin rastro de `dev.`, `workers.dev` ni `localhost` en producción).
- `npx playwright test e2e/seo.spec.ts`: título y descripción al cambiar de idioma, sin etiquetas duplicadas, un único `h1`, jerarquía de encabezados sin saltos y `noindex` local.
- Despliegue y dominios: [despliegue](despliegue.md). Alta en Google: [Search Console](search-console.md).
