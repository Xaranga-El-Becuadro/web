---
type: plan
description: Componentes multimedia reutilizables (placeholder, imagen, youtube-player y visor-imagen) para desarrollar la web con recursos provisionales y vídeos solo de YouTube.
sources:
  - resource: /agents_wiki/front/arquitectura.md
  - resource: /agents_wiki/front/estilos.md
  - resource: /agents_wiki/front/diseno.md
  - resource: /agents_wiki/front/i18n.md
  - resource: /agents_wiki/front/ADR.md
---

# Especificación: componentes multimedia

Desarrollar componentes genéricos para mostrar imágenes, vídeos de YouTube y recursos provisionales, de modo que las secciones se construyan ya con su estructura visual definitiva y los recursos reales se incorporen después sin tocarla.

## Intención

Todavía no hay fotografías ni vídeos definitivos de la xaranga. Las secciones (inicio, nosotros, servicios, galería, patrocinadores) necesitan reservar el espacio exacto de cada recurso para no cambiar de aspecto ni provocar saltos de layout cuando lleguen. Además, todos los vídeos estarán en YouTube: no se almacenarán MP4, así que el reproductor actual (`<video>` con ruta local) no sirve. Se quieren piezas genéricas, sin conocimiento del dominio de la xaranga, que consuman las features posteriores.

## Contexto

- Existen versiones básicas en `src/app/shared/ui/`: `componentes/placeholder/`, `componentes/reproductor-video/` (MP4 local) y `dialogos/visor-imagen/` (un `div` con `role="dialog"`). No existen `imagen` ni `youtube-player`.
- `inicio` y `galeria` consumen `app-reproductor-video` y `galeria` también `app-placeholder`.
- `public/videos/{inicio,galeria}/` solo contienen `.gitkeep`. No existen `public/images/galeria/miniaturas/` ni `public/images/decoracion/`; `public/icons/` está vacía.
- Reglas de capas en [arquitectura](/agents_wiki/front/arquitectura.md): `shared/ui` no importa `features` ni `shared/common`.
- Tokens y contraste de los placeholders en [diseño](/agents_wiki/front/diseno.md) (`--color-placeholder-bg` y `--color-text-on-placeholder`, ADR-12).
- i18n con ngx-translate y paridad de claves vigilada por `core/idioma/i18n-paridad.spec.ts` ([i18n](/agents_wiki/front/i18n.md)).
- Documentación de Angular consultada: `bypassSecurityTrustResourceUrl` es el mecanismo indicado para un iframe construido de forma controlada; `NgOptimizedImage` exige `fill` o ancho y alto.

## Quién lo usa

- Los desarrolladores de las features posteriores (hero, nosotros, servicios, galería, patrocinadores), que consumen los componentes por inputs.
- Los visitantes de la web, en móvil y escritorio, con ratón, teclado, táctil o lector de pantalla.

## Requisitos

- **Placeholder:** representa imagen o vídeo con fondo gris del sistema de diseño, icono centrado, descripción opcional, dimensiones recomendadas opcionales, proporción configurable con `aspect-ratio`, ancho del contenedor y sin saltos. Nunca es interactivo.
- **Imagen:** ruta opcional, `alt`, proporción, `object-fit` (`cover` o `contain`), carga diferida configurable, prioridad, estados de carga y error, placeholder sin ruta o ante un error, ninguna petición con ruta vacía, recuperación al cambiar la ruta, espacio reservado y solicitud de ampliación mediante `output()` sin depender de la galería.
- **Youtube-player:** iframe de YouTube con patrón facade (miniatura local y botón, sin conexión con YouTube hasta la interacción), dominio `youtube-nocookie.com`, id validado, sin API, sin claves y sin librerías; placeholder de vídeo sin id válido; reproducción integrada en el mismo contenedor, sin redirigir ni abrir pestaña; enlace secundario y discreto «Ver en YouTube»; restablecimiento al cambiar el id.
- **Visor-imagen:** `<dialog>` nativo con fondo oscuro, imagen completa sin deformar, cierre (botón, Escape, fondo), colección con índice inicial, navegación anterior y siguiente (botones y flechas), sin controles con una sola imagen, bloqueo y restauración del scroll, gestión y devolución del foco, adaptado a móvil.
- **Proporciones mínimas:** 16:9 (vídeo y foto horizontal), 9:16 (vídeo vertical y Shorts), 3:2 (grupales), 4:5 (servicios), 1:1 (cuadradas) y 2:1 (logotipos de patrocinadores). Por defecto, 16:9 en `youtube-player`.
- **Recursos:** las fotos y miniaturas son locales en `public/images/`; los vídeos solo en YouTube; no se crean carpetas de vídeo local; los componentes funcionan con los directorios vacíos.
- **i18n:** las cadenas de interfaz (imagen y vídeo no disponible, cerrar, anterior, siguiente, ampliar imagen, reproducir vídeo, ver en YouTube, error al cargar) en `es.json` y `ca.json` con las mismas claves.
- **Accesibilidad, rendimiento y convenciones:** HTML semántico, teclado, `focus-visible`, `prefers-reduced-motion`, sin iframes ni conexiones anticipadas, sin layout shift, standalone, `OnPush`, signals, `input()`/`output()`, SCSS con BEM y tokens existentes, sin dependencias nuevas.

## Criterios de aceptación

- [ ] Los cuatro componentes son independientes del dominio y reutilizables.
- [ ] Funcionan con los directorios de imágenes vacíos y sin ningún vídeo real.
- [ ] Los placeholders mantienen la proporción configurada y no son interactivos.
- [ ] Una ruta vacía no genera ninguna petición; un error de carga muestra el placeholder y recupera al cambiar la ruta.
- [ ] No hay conexiones con YouTube ni iframes antes de pulsar el botón de reproducción.
- [ ] El iframe usa solo `https://www.youtube-nocookie.com/embed/<id>` con un id validado; una URL arbitraria se rechaza.
- [ ] Al pulsar reproducir, el vídeo se carga en el mismo contenedor, sin abrir pestaña, y existe el enlace secundario «Ver en YouTube».
- [ ] El visor se abre y cierra por botón, Escape y fondo; navega con botones y flechas; restaura scroll y foco.
- [ ] Las claves `multimedia.*` existen en `es.json` y `ca.json`.
- [ ] `reproductor-video` y `public/videos/` han desaparecido y `inicio` y `galeria` usan los componentes nuevos.
- [ ] `npm test -- --watch=false` y `npm run build` pasan; sin errores en la consola.

## Decisiones

- **Los vídeos son solo de YouTube, con iframe y facade:** no hay MP4 que alojar, y la facade evita conexiones y carga hasta que el usuario lo pide. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Dominio `youtube-nocookie.com` fijo, sin YouTube Data API, claves ni librerías:** menos conexiones y superficie de ataque; no se considera por sí solo garantía de cumplimiento normativo.
- **El enlace «Ver en YouTube» es secundario y no sustituye al reproductor integrado:** los errores internos del iframe de terceros no se pueden detectar de forma fiable y el enlace es la salida en esos casos.
- **Proyecto nuevo:** el de la cabecera está cerrado y no existía un plan de multimedia.

## Dudas pendientes

- El texto legal de privacidad y el aviso de conexiones con YouTube se redactarán en una revisión posterior.

## Discrepancias

Nada: es un proyecto nuevo y no choca con los planes de sistema de diseño, i18n ni cabecera.

## Descartado

- Archivos MP4 locales: la decisión del usuario es alojar todo en YouTube.
- YouTube Data API y claves: no hacen falta y añaden dependencia externa.
- Angular Material o librerías de reproductor o de lightbox: se resuelve con HTML nativo.

## Fuera de alcance

- Hero, nosotros, tarjetas de servicios, galería y patrocinadores definitivos, formulario de contratación y contenido multimedia real.
- Integración con Instagram, gestión de canales y obtención automática de vídeos.
- Backend y almacenamiento local de vídeos.
- Los modelos definitivos de las features `inicio` y `galeria`.
