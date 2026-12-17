---
type: plan
description: Análisis del estado SEO de la web, de lo que generan hoy el HTML y el despliegue, y recomendación razonada de HTML inicial generado en la compilación frente a CSR y SSG, con riesgos y limitaciones del doble idioma.
sources:
  - resource: especificacion.md
---

# Análisis: SEO y metadatos

Qué hay hoy en el HTML, el despliegue y el código, qué limita al SEO y qué opciones hay para que el contenido llegue a los buscadores.

## Intención

Saber con exactitud de qué se parte antes de diseñar: qué metadatos existen, qué ve un rastreador que no ejecuta JavaScript, qué impone Cloudflare y qué cuesta cada forma de renderizar. Así se recomienda con datos, y no por costumbre, la forma de renderizado y se evita proponer algo ya descartado.

## Contexto

- Código revisado: `src/index.html`, `src/main.ts`, `src/app/app.ts`, `app.html`, `app.config.ts`, `core/`, `public/`, `angular.json`, `package.json` y las plantillas de cada sección.
- Documentación consultada: Angular (`outputMode: "static"` y `@angular/ssr`), Cloudflare Workers Static Assets (`_headers`, `not_found_handling`), Workers Builds (rama de producción, comandos por entorno, `--env`) y reglas de redirección para `www`. Search Central y Schema.org se consultan al implementar.
- Wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [i18n](/agents_wiki/front/i18n.md), [datos](/agents_wiki/front/datos.md), [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md), [servicios](/agents_wiki/dominio/servicios.md) y [ADR](/agents_wiki/front/ADR.md).
- La wiki coincide con el código en lo revisado. No hay página de SEO ni de despliegue.

## Situación actual

**HTML inicial (`src/index.html`):** `lang="es"`, `<title>Xaranga El Becuadro</title>`, descripción genérica, `theme-color #111111`, `og:type`, `og:title`, `og:description` y `<link rel="icon" href="favicon.ico">`. Faltan `canonical`, `robots`, `og:url`, `og:image*`, `og:site_name`, `og:locale`, las `twitter:*` y el JSON-LD. El cuerpo es `<app-root>` vacío: sin JavaScript no hay contenido.

**Idioma:** `Idioma` (`core/idioma/idioma.ts`) cambia el idioma de ngx-translate y `document.documentElement.lang`. Nadie actualiza título ni descripción al cambiar de idioma, y el idioma guardado se lee de `localStorage`. Los rastreadores sociales solo ven el `index.html`, siempre en castellano.

**Estructura semántica:** hay un único `h1` (Inicio, nombre de la agrupación), un `h2` por sección (Nosotros, Servicios, Galería, Contacto), `h3` en tarjetas y subsecciones, y `header`, `nav`, `main`, `section`, `article` y `footer`. Es correcta; la auditoría de alt, labels y títulos de iframe se hace en la última fase.

**Recursos:** `public/favicon.ico` (el de Angular), `public/images/logos/` vacío, sin imagen social, y `public/robots.txt` y `sitemap.xml` como marcadores con TODO. Existe `public/images/nosotros/Nosotros.webp` (919×748). Las fotos de `public/images/servicios/` referenciadas por el catálogo no existen.

**Despliegue:** compilación de producción en `dist/web/browser` (`@angular/build:application`, optimizada). Sin `wrangler.*`: los comandos viven en el panel. Hoy el Worker `web` responde en `workers.dev`.

**Palabras clave frente al contenido real:**

| Búsqueda | Dónde cabe de forma natural |
|---|---|
| Xaranga El Becuadro | título, descripción, `h1`, JSON-LD |
| Xaranga / charanga en Valencia | título y descripción |
| Xaranga / charanga en Silla | descripción («Silla, Valencia») y texto de Nosotros |
| Contratar xaranga o charanga en Valencia | `Contacto` («Montamos una fiesta») y descripción («Contacta con nosotros»); sin forzarlo |
| Xaranga para Fallas / fiestas patronales / despedidas | descripción, que lista los servicios reales |
| Música en directo para eventos | descripción |
| Xaranga o charanga para bodas | **no se usa**: no es un servicio real |

No se propone ningún cambio de texto visible. Un texto nuevo para posicionar («contratar xaranga en Valencia») requeriría aprobación aparte.

## Datos y entidades implicados

- **Configuración SEO** (nueva, `core/config/seo.config.ts`): nombre, localidad, provincia, país, entornos con su URL y si se indexan, páginas indexables, imagen social, color de tema y los idiomas y sus `og:locale`.
- **Traducciones** (`public/i18n/es.json` y `ca.json`): `seo.titulo`, `seo.descripcion` y `seo.imagenAlt`. Son la única fuente de los textos: los leen el servicio en el navegador y el generador de la compilación.
- **Redes sociales** (`core/config/redes-sociales.config.ts`): el único perfil con URL real es Instagram; es lo único que entra en `sameAs`.
- **Datos que no existen y no se inventan:** fecha de fundación, dirección, coordenadas, reseñas, premios, precios, correo, perfiles sociales vacíos y el listado de estilos validado.

## Flujos y casos de uso

1. **Rastreador social (WhatsApp, Facebook, Telegram):** pide la URL, lee el `<head>` del `index.html` y pinta la tarjeta. No ejecuta JavaScript.
2. **Googlebot:** lee el HTML inicial, renderiza JavaScript y puede ver el contenido visible. El HTML inicial decide la indexación (`robots`, `canonical`).
3. **Visitante que cambia de idioma:** el servicio SEO actualiza título, descripción y etiquetas sociales en el DOM, sin duplicarlas.
4. **Despliegue de `dev`:** el Worker `web` compila en desarrollo (`noindex`) y publica con cabecera `X-Robots-Tag`.
5. **Despliegue de `main`:** el Worker `web-production` compila en producción (`index, follow`, `canonical` definitivo, sitemap y robots con `Sitemap`).
6. **Dominio equivocado (`workers.dev`, previews, `www`):** `workers.dev` y previews devuelven `noindex`, y `www` redirige con 301.

## Restricciones

- Sin servidor Node ni SSR en tiempo de ejecución: solo archivos estáticos en Cloudflare Workers Static Assets.
- Una sola URL para dos idiomas: no se puede usar `hreflang` honestamente. El HTML inicial es siempre castellano; el valenciano solo se ve con JavaScript. Ese es el límite SEO real de no tener una URL por idioma.
- El generador de la compilación es un script de Node 24 que ejecuta TypeScript directamente. Por eso `seo.config.ts` no puede usar alias (`@core/*`), importar de Angular ni usar sintaxis no borrable (`enum`).
- `noindex` solo funciona si el rastreador puede leerlo: `robots.txt` no puede llevar `Disallow: /` en desarrollo.
- La minificación de `index.html` puede eliminar los comentarios: el punto de inserción del generador no puede ser un comentario.
- Un cambio de comportamiento afecta a las compilaciones actuales: `npm run build` pasa a ser la de desarrollo (`noindex`) y la de producción es `npm run build:prod`.

## Riesgos

- Que el Worker de producción se configure con el comando de desarrollo y salga con `noindex`. Mitigación: `seo:comprobar` y una comprobación manual tras el primer despliegue.
- Que el Worker de desarrollo se configure con el comando de producción y se indexe. Mitigación: el valor por defecto es `noindex` y el dominio `dev.` lleva además la cabecera.
- Que el generador falle al cambiar `index.html`. Mitigación: el generador falla la compilación si no encuentra su punto de inserción.
- `og:image` apuntando a un fichero inexistente: el generador solo escribe la imagen si el fichero existe.
- `wrangler` no es dependencia: `npx` descarga la última versión. Se fija con una dependencia de desarrollo o se acepta (ver Dudas pendientes del diseño).
- `www` sin registro DNS con proxy no redirige.
- JSON-LD con la descripción en castellano aunque el visitante use valenciano: aceptado, porque Google lee el HTML inicial.

## Renderizado: CSR, HTML generado en compilación y SSG

| | CSR actual | HTML inicial generado en la compilación | SSG con `@angular/ssr` |
|---|---|---|---|
| Metadatos en el HTML inicial | no | sí | sí |
| Contenido visible en el HTML inicial | no | no | sí |
| Dependencias nuevas | ninguna | ninguna (Node ya instalado) | `@angular/ssr`, `express` opcional y ficheros de servidor |
| Cambios en la app | ninguno | pequeño servicio y script | loader de ngx-translate sin `HttpClient` relativo, `localStorage`, `IntersectionObserver`, `dialog` y `window` en el servidor, `app.routes.server.ts`, `main.server.ts` |
| Despliegue | estático | estático | estático (`outputMode: "static"`) |
| Riesgo | indexación lenta o nula del contenido | bajo | medio: rompe tests y arquitectura |

**Recomendación:** hacer ahora el HTML inicial generado en la compilación, que cubre WhatsApp y redes y deja la indexación de Google decidida desde el HTML. Dejar SSG como una decisión aparte: en una web de una sola página con contenido casi estático, Google renderiza JavaScript con fiabilidad, así que SSG aporta sobre todo velocidad de primera pintura (LCP) y contenido visible sin JavaScript. Conviene reevaluarlo con las mediciones de Lighthouse de la última fase. Si se aprueba, se hace con un plan nuevo. Antes de aprobarlo hay que saber si el prerenderizado de ngx-translate resulta viable con la versión instalada.

**Versiones estáticas por idioma (futuro):** una URL por idioma (`/` y `/ca/`) permitiría `hreflang` correcto y HTML inicial en valenciano. Exige Router o prerenderizado de dos rutas y cambia la navegación: queda fuera sin aprobación.

## Decisiones

- **Generar el HTML inicial en la compilación con un script, sin SSG**: es la solución más pequeña que cumple «metadatos sin JavaScript» sin dependencias nuevas. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **SSG solo recomendado y pendiente de aprobación**: cambia la arquitectura y las pruebas; se evalúa con mediciones.
- **No usar `hreflang` mientras haya una URL para dos idiomas.**
- **La descripción del JSON-LD va en castellano**: coincide con el HTML inicial.
- **Ningún cambio de texto visible**: lo pide el encargo («no modificar sustancialmente los textos»).

## Dudas pendientes

- Si el prerenderizado de ngx-translate es viable con la versión instalada: solo se averigua si se aprueba SSG.
- Qué mejoras de rendimiento hacen falta: se sabe tras medir.

## Descartado

- **SSR en tiempo de ejecución o servidor Node permanente.**
- **Router para tener una URL por idioma**, sin aprobación.
- **Meta etiquetas solo desde TypeScript**: los rastreadores sociales no las verían.
- **`robots.txt` con `Disallow: /` en desarrollo**: impediría leer `noindex`.

## Fuera de alcance

- Implementar SSG o varias URLs por idioma.
- Google Analytics, Tag Manager y publicidad.
- Cambiar textos visibles o el diseño.
