---
description: Capas core, shared y features, reglas de dependencias, alias de importación y comportamiento de la cabecera
---

# Arquitectura de la web

- Aplicación Angular de una sola página en la raíz del repositorio, con componentes standalone y `OnPush`. Sin router y sin SSR. Solo consulta un servicio propio, el Worker de disponibilidad `web-calendar` ([calendario de disponibilidad](calendario.md)); el resto de datos son estáticos.
- `src/app/app.html` compone cabecera, las cinco secciones dentro de `<main>`, pie y botón de WhatsApp. Cada sección tiene un `id` que es su ancla.

## Capas

- `core/`: configuración y servicios sin interfaz (`config/`, `idioma/`, `seo/`). `config/servicios.config.ts` guarda el catálogo de servicios que usan Servicios y Contacto. Decisión en ADR-27 de [ADR.md](ADR.md). `config/disponibilidad.config.ts` guarda las URL de la API de disponibilidad y de horas y la ventana de meses, y `config/disponibilidad.reglas.ts` la copia de las reglas del Worker que usa el cliente ([calendario de disponibilidad](calendario.md)). `config/seo.config.ts` es la configuración SEO y no importa nada; `seo/seo.ts` actualiza título y descripción al cambiar de idioma ([SEO y metadatos](seo.md)).
- `shared/ui/`: componentes genéricos que desconocen el dominio de la xaranga (`placeholder`, `imagen`, `youtube-player`, `tiktok-player` y `visor-imagen`, más `multimedia.model.ts` con `Proporcion`, `PROPORCIONES`, `ImagenVisor`, `idYoutubeValido` e `idTiktokValido`). Usan `ngx-translate` para sus textos de interfaz (`multimedia.*`), que es una librería y no una capa del proyecto. Decisiones en ADR-17 a ADR-20 y ADR-39 de [ADR.md](ADR.md).
- `shared/common/`: elementos comunes específicos de esta web (`cabecera`, `pie-pagina`, `selector-idioma`, `boton-whatsapp`).
- La cabecera (`shared/common/cabecera/`) contiene el selector de idioma, el menú móvil y la detección de la sección activa: marca con `aria-current="location"` el enlace de la sección visible mediante un `IntersectionObserver` sobre las cinco anclas (sin eventos de scroll), y lo inicializa con `location.hash`. Solo enlaza Nosotros, Servicios y Galería, más el logo (`#inicio`) y «Contrátanos» (`#contacto`). Decisión en ADR-16 de [ADR.md](ADR.md).
- `/scripts/seo/` (fuera de `src/`) contiene los scripts de compilación que generan el HTML inicial, `robots.txt`, `sitemap.xml` y `_headers` por entorno, y leen `core/config/seo.config.ts` y `redes-sociales.config.ts`.
- `/workers/` (fuera de `src/`) contiene los Workers de Cloudflare `auth-dev` (autenticación de desarrollo) y `calendar` (API de disponibilidad y de horas de inicio), con un `tsconfig.json` común; no importan nada de `src/` ni de Angular ([despliegue](despliegue.md)).
- `features/`: una carpeta por sección (`inicio`, `nosotros`, `servicio`, `galeria`, `contacto`) con sus propios componentes, modelos, datos y servicios.
- Inicio, el pie (`pie-pagina`) y el botón flotante de WhatsApp (`boton-whatsapp`) están implementados; el botón se muestra deshabilitado mientras no haya teléfono en la configuración.
- Nosotros está terminada, con su foto `02-grupo.webp` (constante `FOTO_GRUPO` en `/src/app/features/nosotros/nosotros.ts`). Servicios está terminada con fotos provisionales (ver [datos](/agents_wiki/front/datos.md)). Galería está terminada con contenido provisional: cuatro fotos en placeholder y cuatro vídeos reales (dos de YouTube y dos de TikTok), que se activan añadiendo su `ruta` o `idYoutube` en `galeria.data.ts`. Usa `imagen`, `youtube-player`, `tiktok-player` y `visor-imagen` de `shared/ui` y el config de redes de `core`, sin depender de otras features. Contacto está terminada: formulario tipado (`contacto.ts`), datos (`contacto.data.ts`), validadores (`contacto.validadores.ts`), el calendario de disponibilidad (`calendario/`), el servicio `servicios/disponibilidad.ts` y `servicios/whatsapp.ts`, que genera el mensaje y el enlace y es la única pieza que abre el navegador (ver [contratación](/agents_wiki/dominio/contratacion.md)). El teléfono se inyecta con `TELEFONO_WHATSAPP` (`core/config/contacto.config.ts`), que por defecto vale el de `CONTACTO_CONFIG` y los tests sustituyen. El calendario y su servicio viven dentro de `features/contacto/` porque las features no se importan entre sí ([calendario de disponibilidad](calendario.md)).

## Reglas de dependencias

- `app` importa `features`, `shared` y `core`.
- `features` importa `shared` y `core`, y sus propios elementos internos. Nunca otra feature.
- `shared/common` importa `shared/ui` y `core`; `shared/ui` solo importa otros elementos de `shared/ui`.
- `shared` no importa `features`; `core` no importa `shared` ni `features`.
- No hay dependencias circulares.

## Alias de importación

- `@core/*`, `@shared/*` y `@features/*`, definidos en `/tsconfig.json`.
- Entre archivos cercanos de una misma funcionalidad se usan rutas relativas.

## Convenciones de código

- Nombres de archivo en kebab-case sin sufijo `.component`; nombres de dominio en castellano.
- Estado con signals, `inject()`, `input()`/`output()`, y control de flujo `@if`/`@for`/`@switch`.
- Formularios con Reactive Forms.
- Cada componente tiene cuatro archivos: `.ts`, `.html`, `.scss` y `.spec.ts`.
- Por qué se eligió cada cosa: [decisiones de la web](/agents_wiki/front/ADR.md).
