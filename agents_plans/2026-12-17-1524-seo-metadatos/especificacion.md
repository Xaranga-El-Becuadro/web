---
type: plan
description: Preparar la web para que Google y las redes sociales la encuentren y la muestren bien, con dos entornos (desarrollo sin indexar y producción indexable) y todo el SEO centralizado en una configuración.
sources:
  - resource: /agents_wiki/front/arquitectura.md
    title: Arquitectura de la web
  - resource: /agents_wiki/front/i18n.md
    title: Internacionalización
  - resource: /agents_wiki/front/ADR.md
    title: Decisiones de la web
  - resource: /agents_wiki/front/compilar-y-arrancar.md
    title: Compilar y arrancar
---

# Especificación: SEO y metadatos

Dejar la web pública de Xaranga El Becuadro lista para posicionarse en Google por la contratación de actuaciones en Valencia y alrededores, y para que su enlace se vea bien al compartirlo, con un entorno de desarrollo que nunca se indexe.

## Intención

La web está desplegada sin ninguna preparación SEO: el `index.html` tiene un título y una descripción genéricos y dos etiquetas Open Graph, y nada más (ni `canonical`, ni `robots`, ni Twitter Cards, ni datos estructurados). El `robots.txt` y el `sitemap.xml` son marcadores vacíos. Hoy cualquier despliegue es indexable por defecto, y el repositorio no tiene configuración de Cloudflare.

Se quiere que quien busque «xaranga» o «charanga» en Valencia o Silla encuentre la web, que WhatsApp y las redes muestren una previsualización correcta y que el dominio definitivo se active cambiando un único sitio. El porqué de la forma de hacerlo: los rastreadores sociales no ejecutan JavaScript, así que lo esencial tiene que estar en el HTML que genera la compilación. Y como hay dos entornos que salen del mismo repositorio, el entorno seguro (sin indexar) tiene que ser el que sale cuando nadie elige nada.

## Contexto

- La web es Angular standalone de una sola página, sin router ni backend, con anclas, i18n `es` y `ca` y vídeos de YouTube con facade. Ver [arquitectura](/agents_wiki/front/arquitectura.md) e [i18n](/agents_wiki/front/i18n.md).
- Entornos acordados, ambos desde el mismo repositorio de GitHub:
  - Desarrollo: Worker `web`, rama `dev`, `https://dev.xarangaelbecuadro.com`. Sin indexar.
  - Producción: Worker `web-production`, rama `main`, `https://xarangaelbecuadro.com`. Indexable y dominio canónico.
  - `www.xarangaelbecuadro.com` redirige con 301 al dominio sin `www`.
- El dominio `xarangaelbecuadro.com` ya está en Cloudflare (lo ha confirmado el responsable). Hoy la web también responde en `web.raulmontero044.workers.dev`.
- Estado del código al empezar: `src/index.html` con `<title>`, descripción, `theme-color` `#111111` y dos Open Graph; `public/favicon.ico` es el icono por defecto de Angular (15086 bytes); `public/images/logos/` está vacío; no hay `wrangler.*`, `_headers` ni `_redirects`; `public/robots.txt` y `public/sitemap.xml` son marcadores.
- Servicios reales: Fallas, fiestas patronales, moros y cristianos, Semana Santa, despedidas y eventos privados ([servicios](/agents_wiki/dominio/servicios.md)). No hay «bodas».
- No existen skills `/do-test*`: se testea con Vitest y Playwright y el falsador `/.claude/skills/do-skill/subagents/falsador.md`.

## Quién lo usa

- Quien busca contratar una xaranga o charanga en Valencia y Silla (ayuntamientos, comisiones falleras y festeras, particulares y empresas).
- Quien recibe el enlace por WhatsApp o redes y necesita una previsualización correcta.
- El equipo, que despliega `dev` y `main` sin tocar nada a mano entre un despliegue y otro.

## Requisitos

- Título, descripción, `robots`, `canonical`, `theme-color` e iconos en el HTML inicial, un solo `<title>` y una sola descripción, sin `meta keywords`.
- Open Graph y Twitter Cards con URLs absolutas y en el HTML inicial.
- Datos estructurados JSON-LD: `MusicGroup` y `WebSite`.
- `robots.txt`, `sitemap.xml` y cabeceras `X-Robots-Tag` según el entorno. Desarrollo: `noindex, nofollow`, sin sitemap y sin `Disallow: /`. Producción: indexable, con sitemap de la URL principal.
- Un único sitio de configuración: dominio, URLs, nombre, localidad, imagen social, color y entorno.
- Entorno seguro por defecto: una compilación sin argumentos sale con `noindex`.
- Misma optimización de producción en ambos entornos desplegados, sin duplicar proyecto ni componentes y sin depender de `window.location.hostname`.
- Título y descripción que cambian con el idioma, sin duplicar etiquetas.
- Los Workers `web` y `web-production` se despliegan de forma independiente, y `workers.dev` y las previews no generan contenido duplicado indexable.
- Pruebas automáticas sobre el HTML generado de cada entorno, no solo unitarias.
- Documentación (wiki) de qué es automático y qué es manual en Cloudflare y Search Console.

## Criterios de aceptación

- [ ] El HTML compilado de desarrollo lleva `noindex, nofollow` y no publica sitemap ni dominio de producción.
- [ ] El HTML compilado de producción lleva `index, follow`, `canonical` `https://xarangaelbecuadro.com/` y ninguna referencia a `dev.` ni a `workers.dev`.
- [ ] Ambos HTML tienen un único `<title>`, una única descripción y ninguna etiqueta duplicada.
- [ ] Open Graph y Twitter Cards completos y con URLs absolutas; la imagen social solo aparece cuando existe el fichero.
- [ ] El JSON-LD es válido y coincide con el contenido visible.
- [ ] `robots.txt` y `sitemap.xml` son coherentes con el entorno.
- [ ] Al cambiar de idioma cambian título y descripción, y `lang` sigue sincronizado.
- [ ] `npm test -- --watch=false`, `npm run test:e2e`, `npm run seo:comprobar` y las compilaciones de los dos entornos pasan.
- [ ] No cambia ningún texto visible ni el diseño.
- [ ] La guía de Cloudflare y de Search Console distingue lo automático de lo manual.
- [ ] Las métricas de Lighthouse se miden antes de darse por cumplidas.

## Decisiones

- **Dominio definitivo `xarangaelbecuadro.com`, con `dev.xarangaelbecuadro.com` para desarrollo**: lo confirma el responsable. El `.es` del encargo anterior queda fuera.
- **Dos Workers desde un solo repositorio**: evita duplicar código; cada rama despliega en el suyo.
- **Entorno seguro por defecto**: una compilación sin argumentos es la de desarrollo (`noindex`), para no indexar nada por descuido.
- **Metadatos en el HTML inicial, no solo en TypeScript**: los rastreadores sociales no ejecutan JavaScript.
- **Textos meta sin «bodas»**: no es un servicio real; si se confirma, se cambia en un solo fichero.
- **Sin `og:image` hasta que exista `public/images/seo/og-image.jpg`**: no se referencian ficheros inexistentes ni se reutiliza una imagen con otras dimensiones.
- **Favicon actual hasta tener el logo**: no se puede crear ni modificar un logo.
- **JSON-LD sin teléfono ni `VideoObject`**: el responsable no quiere publicar el teléfono, y `VideoObject` exige `uploadDate`, que no se tiene.
- **Un solo `tareas.md`**: el responsable prefiere un único fichero de tareas.

## Dudas pendientes

- ¿Se confirma que en bodas no se toca, o se añade el servicio (fuera de este plan)?
- `alternateName` y `genre` del JSON-LD: no hay datos reales validados, así que quedan fuera hasta confirmarlos.
- Imagen social 1200×630, logo y favicon definitivos: recursos pendientes.
- Si Cloudflare Access en desarrollo debe activarse o solo documentarse (se incluye la tarea manual).

## Descartado

- Detectar el entorno con `window.location.hostname`: no vale para el HTML inicial y es frágil.
- Elegir el entorno con una variable en el panel de Cloudflare: depende de recordarla en cada Worker; se versiona en `package.json`.
- Duplicar el proyecto o los componentes por entorno.
- `meta keywords` y texto oculto.
- `hreflang` apuntando a la misma URL para los dos idiomas.
- `VideoObject` (falta `uploadDate`) y `LocalBusiness` (no hay dirección ni horario).

## Fuera de alcance

- Google Analytics, Tag Manager, publicidad y seguimiento.
- Backend, base de datos, agenda de actuaciones y funciones comerciales nuevas.
- Cambios de diseño o de textos visibles.
- Añadir «bodas» a Servicios.
- Cambiar la navegación o introducir Angular Router.
- Implementar SSG (solo se recomienda).
- Configuración directa de la cuenta de Cloudflare, DNS e IONOS: se documenta, no se toca.
