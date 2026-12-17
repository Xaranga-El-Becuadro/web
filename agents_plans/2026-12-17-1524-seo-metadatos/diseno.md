---
type: plan
description: Diseño del SEO: configuración única en core, servicio que actualiza título y descripción por idioma, script de compilación que escribe el HTML inicial, robots, sitemap y cabeceras por entorno, y wrangler.jsonc con dos Workers.
sources:
  - resource: analisis.md
---

# Diseño: SEO y metadatos

Una configuración SEO única y dos piezas que la consumen: un servicio Angular que mantiene título y descripción al cambiar de idioma, y un script de compilación que escribe en `dist/web/browser` el HTML inicial, `robots.txt`, `sitemap.xml` y `_headers` de cada entorno.

## Intención

Que el entorno y el dominio se decidan en un solo sitio, que lo esencial llegue al rastreador sin ejecutar JavaScript y que olvidarse de configurar algo deje la web sin indexar, en vez de indexada por error. Se evita Angular `fileReplacements` y la detección por hostname: el navegador no necesita saber el entorno, porque el HTML que lo describe ya sale generado.

## Contexto

- Cadena: [especificación](especificacion.md) y [análisis](analisis.md). Wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [i18n](/agents_wiki/front/i18n.md), [datos](/agents_wiki/front/datos.md) y [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md).
- Reglas de capas: `core` no depende de nada. `core/config/seo.config.ts` no importa nada, para que Node 24 pueda ejecutarlo.
- El proyecto compila con `@angular/build:application`, salida `dist/web/browser`, configuración por defecto `production` (optimizada).
- Angular, Cloudflare y Schema.org se vuelven a consultar con Context7 al escribir cada pieza.

## Visión general

```
public/i18n/es.json, ca.json ──┐  seo.titulo, seo.descripcion, seo.imagenAlt
core/config/seo.config.ts ─────┤  entornos, URLs, localidad, imagen, color, páginas
core/config/redes-sociales.config.ts ┤  sameAs
                               ├─► scripts/seo/generar.ts   (funciones puras)
                               │        ▲
 ng build  ──► dist/web/browser ─► scripts/seo/aplicar.ts --entorno=X
                                         └─► index.html, robots.txt, sitemap.xml, _headers
 core/seo/seo.ts (Title + Meta, al cambiar el idioma) ◄── traducciones
```

### Estructura de ficheros nueva

```
src/app/core/config/seo.config.ts      configuración única
src/app/core/config/seo.config.spec.ts
src/app/core/seo/seo.ts                servicio (Title y Meta por idioma)
src/app/core/seo/seo.spec.ts
scripts/seo/generar.ts                 funciones puras: etiquetas, JSON-LD, robots, sitemap, cabeceras
scripts/seo/generar.test.ts            node:test
scripts/seo/aplicar.ts                 CLI: lee dist, escribe ficheros por entorno
scripts/seo/comprobar.ts               compila y verifica los dos entornos
e2e/seo.spec.ts                        Playwright: runtime
wrangler.jsonc                         dos Workers
```

Cambian `src/index.html`, `package.json`, `src/app/app.ts`, `public/i18n/es.json` y `ca.json`, y se eliminan `public/robots.txt` y `public/sitemap.xml` (los genera el script).

## Cambios en datos

### `core/config/seo.config.ts`

Un objeto `SEO_CONFIG` con `as const satisfies`:

- `nombre` («Xaranga El Becuadro»), `localidad` («Silla»), `provincia` («Valencia»), `pais` («España»), `codigoPais` («ES»).
- `entornos`: `desarrollo` (`https://dev.xarangaelbecuadro.com`, `indexar: false`) y `produccion` (`https://xarangaelbecuadro.com`, `indexar: true`). El tipo `EntornoSeo` sale de las claves.
- `paginasIndexables: ['/']`: el sitemap sale de aquí; añadir una página futura es añadir una ruta.
- `idiomas`: `es` con `og:locale` `es_ES` y `ca` con `ca_ES`; el idioma predeterminado es `es`.
- `imagenSocial`: `ruta: '/images/seo/og-image.jpg'`, `ancho: 1200`, `alto: 630`. El script comprueba que el fichero existe antes de usarla.
- `colorTema: '#111111'` (el actual).

### Traducciones

Claves nuevas en los dos JSON, mismas claves en ambos (el test de paridad lo comprueba):

| Clave | Castellano | Valenciano |
|---|---|---|
| `seo.titulo` | Xaranga El Becuadro \| Charanga en Valencia para fiestas y eventos | Xaranga El Becuadro \| Xaranga a València per a festes i esdeveniments |
| `seo.descripcion` | Somos Xaranga El Becuadro, una charanga de Silla, Valencia. Ponemos música y diversión en Fallas, fiestas patronales, despedidas y eventos. ¡Contacta con nosotros! | Som Xaranga El Becuadro, una xaranga de Silla, València. Posem música i diversió a Falles, festes patronals, comiats i esdeveniments. Contacta amb nosaltres! |
| `seo.imagenAlt` | Xaranga El Becuadro, la xaranga de Silla (Valencia) | Xaranga El Becuadro, la xaranga de Silla (València) |

Son propuestas de textos: la propuesta del encargo cambia «bodas» por los servicios reales. Quedan pendientes de validar por el responsable.

### Servicio `core/seo/seo.ts`

- Se inyecta en `app.ts`, igual que `Idioma`.
- Con `effect`, al cambiar `Idioma.actual()` espera la traducción y actualiza con `Title.setTitle` y `Meta.updateTag` (nunca `addTag`, para no duplicar): `description`, `og:title`, `og:description`, `twitter:title`, `twitter:description`, `og:locale` y `twitter:image:alt` si existe.
- No lee el entorno ni toca `canonical`, `robots` ni la imagen: eso ya viene en el HTML.
- No duplica la lógica de `Idioma`: solo lo observa.

### Script `scripts/seo/generar.ts` (funciones puras)

Recibe `{ entorno, config, textos (es.json), redes, imagenExiste }` y devuelve:

- **Bloque `<head>`:** `title`, `description`, `robots`, `canonical`, `theme-color`, iconos, `og:*` (`type` `website`, `site_name`, `title`, `description`, `url`, `locale`, `locale:alternate`, y `image`, `image:alt`, `image:width`, `image:height` solo si la imagen existe), `twitter:card` (`summary_large_image` con imagen, `summary` sin ella), `twitter:title`, `twitter:description` y `twitter:image` con `twitter:image:alt` si hay imagen, y el JSON-LD.
- **`robots`:** `index, follow` en producción y `noindex, nofollow` en desarrollo.
- **`robots.txt`:** `User-agent: *` y `Allow: /` en ambos, más `Sitemap: <url>/sitemap.xml` solo en producción.
- **`sitemap.xml`:** solo producción, con las `paginasIndexables` en URLs absolutas y sin `lastmod`.
- **`_headers`:** desarrollo: `/*` con `X-Robots-Tag: noindex, nofollow`. Producción: `https://*.workers.dev/*` con `X-Robots-Tag: noindex`.

### JSON-LD

Un único `<script type="application/ld+json">` con `@graph`:

- `MusicGroup` (`@id` `<url>/#grupo`): `name`, `description` (castellano), `url`, `foundingLocation` (`Place` con `PostalAddress`: `addressLocality` Silla, `addressRegion` Valencia, `addressCountry` ES) y `sameAs` (solo Instagram). `image` solo si existe `og-image.jpg`. Sin `logo`, `genre`, `alternateName` ni `contactPoint` hasta tener datos reales y validados.
- `WebSite` (`@id` `<url>/#web`): `name`, `url`, `inLanguage` (`es`, `ca`) y `publisher` apuntando al grupo.
- No se generan `VideoObject` ni `LocalBusiness`.

### Punto de inserción en `index.html`

`src/index.html` conserva un bloque SEO base **seguro** (`robots` `noindex, nofollow`, un solo `title` y una sola descripción, sin Open Graph duplicado) y un marcador que no sea un comentario (se elige `<meta name="seo-marcador">`, porque la minificación elimina comentarios). `aplicar.ts` borra del HTML compilado todas las etiquetas SEO anteriores y el marcador, e inserta el bloque generado. Si no encuentra el marcador, falla la compilación.

### Scripts de `package.json`

| Script | Qué hace |
|---|---|
| `build` | `ng build` y `node scripts/seo/aplicar.ts --entorno=desarrollo`. Por defecto: sin indexar. |
| `build:prod` | `ng build` y `node scripts/seo/aplicar.ts --entorno=produccion`. |
| `test:seo` | `node --test scripts/seo/`. |
| `seo:comprobar` | `node scripts/seo/comprobar.ts`: compila ambos entornos en `dist/seo-check/<entorno>` y verifica HTML, `robots.txt`, `sitemap.xml` y `_headers`. |

Las dos compilaciones usan la misma optimización de producción; solo cambia el `--entorno` del script posterior. `npm start` (servidor local) sirve `src/index.html` con el bloque base seguro, es decir, `noindex`.

### `wrangler.jsonc`

- Nivel superior: `name: "web"`, `compatibility_date`, `assets.directory: "./dist/web/browser"`, `workers_dev: true`, `preview_urls: true`.
- `env.production`: `workers_dev: false` y `preview_urls: false`. Con `--env production` el Worker se llama `web-production` (se comprueba con `wrangler deploy --dry-run`).
- No declara `routes` ni dominios personalizados: se conectan en el panel (tarea manual), para que ningún despliegue toque DNS ni dominios.

### Comandos de cada Worker (a poner en el panel)

| | Worker `web` (desarrollo) | Worker `web-production` |
|---|---|---|
| Rama de producción | `dev` | `main` |
| Build command | `npm run build` | `npm run build:prod` |
| Deploy command | `npx wrangler deploy` | `npx wrangler deploy --env production` |
| Directorio de salida | `dist/web/browser` | `dist/web/browser` |
| Builds de ramas no producción | solo si hace falta (previews con `noindex`) | desactivados |
| Variables de entorno | ninguna | ninguna |

Un `push` a `dev` solo dispara el Worker `web`; un `push` a `main`, solo `web-production`.

### Manual en Cloudflare y Search Console

Dominios personalizados `dev.` y raíz, redirección 301 de `www`, HTTPS, Cloudflare Access en desarrollo, y la guía de Search Console (DNS TXT, sitemap, inspección y solicitud de indexación) se detallan como tareas manuales del plan; la guía definitiva va a la wiki.

## Anexos

- No hay anexo de diseño web: ninguna pantalla cambia. Las mejoras de la última fase que toquen marcado se aprueban antes de aplicarlas.

## Decisiones

- **Una sola configuración SEO sin imports, ejecutable por Angular y por Node**: dominio, nombre y entornos se cambian en un único fichero. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **El entorno lo decide el script de compilación, no Angular**: el navegador no necesita saberlo, el HTML ya sale generado, y la optimización es idéntica en los dos Workers. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`npm run build` es el entorno seguro (`noindex`) y `build:prod` el indexable**: un descuido no indexa nada. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Textos meta en `es.json` y `ca.json`**: una fuente para el servicio y el script, y los revisa el test de paridad.
- **Dos Workers desde un `wrangler.jsonc` con `env.production`**: nombres `web` y `web-production` sin colisión, y la configuración queda versionada. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Producción cierra `workers.dev` y las previews, y todo lo que quede responde `noindex` por cabecera**: evita contenido duplicado. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Sin `routes` en `wrangler.jsonc`**: ningún despliegue modifica dominios o DNS.
- **JSON-LD con `MusicGroup` y `WebSite` en un `@graph`**, solo con datos reales.

## Dudas pendientes

- ¿Se fija `wrangler` como dependencia de desarrollo o se usa `npx` en cada build? Recomendado: dependencia de desarrollo, para que los dos Workers usen la misma versión.
- `theme-color`: se mantiene `#111111` (el actual); si el responsable prefiere un color corporativo, se cambia en `seo.config.ts`.
- `alternateName`, `genre` y `logo` del JSON-LD: pendientes de datos reales.
- Imagen social, logo y favicon definitivos: pendientes.

## Descartado

- **`fileReplacements` por entorno**: obliga a mantener la elección en `angular.json` y en el script; no aporta nada porque el servicio no necesita el entorno.
- **Una variable `SEO_ENTORNO` en el panel**: depende de recordarla en cada Worker.
- **`window.location.hostname`**.
- **Elegir `index, follow` por defecto**: un descuido indexaría el entorno de pruebas.
- **Un generador con comentarios HTML como marcador**: la minificación los elimina.
- **Declarar rutas y dominios en `wrangler.jsonc`**: un despliegue podría modificar la cuenta.
- **`hreflang` con una sola URL.**
- **`VideoObject` y `LocalBusiness`.**

## Fuera de alcance

- SSG y varias URLs por idioma.
- Cambios de diseño, de textos visibles y de la navegación.
- Analítica, publicidad y Search Console automatizada.
