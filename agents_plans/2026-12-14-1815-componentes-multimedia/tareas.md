---
type: plan
description: Tareas para crear y evolucionar los componentes multimedia (placeholder, imagen, youtube-player, visor-imagen), sustituir reproductor-video, limpiar public/videos y documentar.
sources:
  - resource: diseno/diseno-web.md
---

# Tareas: componentes multimedia

Implementa el [diseño](diseno.md) en `src/app/shared/ui/` y actualiza los consumidores `inicio` y `galeria`.

## Intención

Dejar cuatro componentes genéricos, accesibles y probados sin red, que permitan construir las secciones con recursos provisionales y reservar su espacio final. Se parte de `placeholder`, `reproductor-video` y `visor-imagen` básicos; se reutilizan los tokens y el sistema i18n existentes.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md) y [diseño web](diseno/diseno-web.md). Wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [diseño](/agents_wiki/front/diseno.md), [i18n](/agents_wiki/front/i18n.md), [ADR](/agents_wiki/front/ADR.md) (último: ADR-16).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*`, sin commit, push ni merge si no se piden. No se actualiza la wiki hasta que todo esté implementado y verificado.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npm run format`; `format:check` falla por CRLF en ficheros ajenos: comprobar solo los modificados con `npx prettier --check`.
- Tests con Vitest (`vitest/globals`, jsdom): `HTMLDialogElement.showModal` y `close` se simulan y se restauran en `afterEach`. Ningún test hace peticiones a YouTube.
- Antes de usar `DomSanitizer` o la API de `<dialog>`, consultar la documentación vigente con Context7.
- No eliminar recursos multimedia del usuario; no descargar fotos ni vídeos; no inventar fotografías.

## Tareas

- [✅] **1. Claves `multimedia.*` en los dos JSON**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: grupo `multimedia` con `imagenNoDisponible`, `videoNoDisponible`, `cerrar`, `anterior`, `siguiente`, `ampliar`, `reproducir`, `verEnYoutube` y `errorCarga`, con el texto en castellano y en valenciano. Dejar `placeholder.imagen` hasta la tarea 7.
  - Verificación: ambos JSON válidos, `i18n-paridad.spec.ts` pasa y `npx prettier --check` en ellos.

- [✅] **2. Modelo de multimedia**
  - Archivos: `src/app/shared/ui/multimedia.model.ts`, `src/app/shared/ui/multimedia.model.spec.ts`.
  - Cambio: `Proporcion`, `PROPORCIONES`, `ImagenVisor` e `idYoutubeValido` (`/^[A-Za-z0-9_-]{11}$/`). El spec cubre ids válidos, vacíos, cortos, largos, con URL completa y con caracteres peligrosos.
  - Verificación: el spec pasa; el fichero no importa nada de `features`, `core` ni `shared/common`.

- [✅] **3. Evolucionar `placeholder`**
  - Archivos: `src/app/shared/ui/componentes/placeholder/placeholder.{ts,html,scss,spec.ts}`.
  - Cambio: inputs `tipo`, `descripcion`, `dimensiones` y `proporcion`; `--proporcion` con 3/2 imagen y 16/9 vídeo por defecto; iconos SVG inline con `currentColor` y `aria-hidden`; con descripción `role="img"` y `aria-label`, sin ella decorativo; no interactivo. Desaparece `etiqueta`. BEM, tokens, Mobile First. Spec: creación, imagen y vídeo, descripción opcional, dimensiones y proporciones.
  - Verificación: spec pasa; el contraste de texto y fondo coincide con la tabla de `front/diseno.md`; no hay valores sueltos de color ni medida.

- [✅] **4. Crear `imagen`**
  - Archivos: `src/app/shared/ui/componentes/imagen/imagen.{ts,html,scss,spec.ts}`.
  - Cambio: inputs `origen`, `alt`, `proporcion`, `ajuste`, `prioridad`, `ampliable` y output `ampliar`; estado `cargando`/`cargada`/`error` reiniciado con un `effect` al cambiar `origen`; sin `<img>` si no hay ruta; `loading`, `fetchpriority` y `decoding` según el diseño; placeholder en error; botón de ampliar solo con `ampliable` y estado `cargada`; contenedor con `aspect-ratio`. Spec: ruta válida, sin ruta, error (evento `error`), cambio de ruta, `alt`, `ampliar`, `loading` y `fetchpriority`.
  - Verificación: spec pasa; sin ruta no existe ningún `<img>`; no importa `visor-imagen` ni `galeria`.

- [✅] **5. Crear `youtube-player`**
  - Archivos: `src/app/shared/ui/componentes/youtube-player/youtube-player.{ts,html,scss,spec.ts}`.
  - Cambio: inputs `videoId`, `titulo`, `miniatura`, `proporcion` y `autoplay`; estados sin vídeo, facade y activado; URL `https://www.youtube-nocookie.com/embed/<id>?rel=0&playsinline=1[&autoplay=1]` con `bypassSecurityTrustResourceUrl` solo sobre ella; iframe con `title`, `allow`, `allowfullscreen` y `referrerpolicy`; foco al iframe tras activar; reinicio al cambiar el id; miniatura rota con fondo provisional y botón; enlace «Ver en YouTube» (`target="_blank"`, `rel="noopener noreferrer"`) con id válido. Spec: los casos de la sección de testing del diseño, sin conexión real.
  - Verificación: spec pasa; en un test no existe `iframe` antes del clic; `src` empieza por `https://www.youtube-nocookie.com/embed/`; una URL completa como `videoId` produce placeholder; ni el HTML ni el código mencionan `ytimg.com`.

- [✅] **6. Reescribir `visor-imagen`**
  - Archivos: `src/app/shared/ui/dialogos/visor-imagen/visor-imagen.{ts,html,scss,spec.ts}`.
  - Cambio: `<dialog>` con `showModal()`, inputs `imagenes` e `indice`, output `cerrado`, método `abrir()`; cierre por botón, `cancel` (Escape) y clic en el fondo, sin cerrar al pulsar la imagen; navegación circular con botones y flechas; sin controles con una sola imagen; colección vacía no abre; bloqueo y restauración de `overflow` en `<html>`, también al destruir; foco devuelto al disparador; texto con `multimedia.*`; listeners solo mientras está abierto.
  - Verificación: spec pasa con `showModal`/`close` simulados; al destruir abierto se restaura el scroll; no queda ningún listener tras cerrar.

- [✅] **7. Sustituir `reproductor-video` en los consumidores**
  - Archivos: `src/app/features/inicio/inicio.{ts,html,spec.ts}`, `src/app/features/galeria/galeria.{ts,html}`, `src/app/shared/ui/componentes/reproductor-video/` (borrar), `public/i18n/*.json`.
  - Cambio: `inicio` usa `app-youtube-player` y su spec comprueba el nuevo selector; `galeria` usa `app-youtube-player` en el caso `video` y `app-imagen` en el `@default`, con `[alt]` y sin `[origen]` mientras sea `null`; borrar los cuatro ficheros de `reproductor-video`; quitar `placeholder.imagen` de los JSON solo si Grep confirma que nadie lo usa. Modelos y `.data.ts` no cambian.
  - Verificación: `Grep` de `reproductor-video` y `ReproductorVideo` en `src/` sin resultados; specs de `inicio` y `galeria` pasan.

- [✅] **8. Recursos estáticos**
  - Archivos: `public/videos/` (retirar), `public/images/galeria/miniaturas/.gitkeep`, `public/images/decoracion/.gitkeep`.
  - Cambio: comprobar con `ls` que `public/videos/inicio/` y `public/videos/galeria/` solo contienen `.gitkeep` y que nada en `src/` las referencia; si es así, retirarlas; si hay algo más, parar y preguntar. Crear las dos carpetas nuevas con `.gitkeep`. No tocar `public/temporal/` ni ningún recurso del usuario.
  - Verificación: `public/videos/` ya no existe; las dos carpetas nuevas existen; `npm run build` pasa.

- [✅] **9. Verificación final**
  - Archivos: ninguno de código.
  - Verificación: `npm test -- --watch=false` y `npm run build` pasan; `npx prettier --check` en los ficheros nuevos y modificados. Comprobación manual con `npm start` en 320, 768 y 1440 px: placeholders con la proporción correcta y sin saltos; sin peticiones a YouTube en la pestaña Red antes de pulsar; tras pulsar, el vídeo (con un id real de prueba facilitado por el usuario) se reproduce en el mismo contenedor, el enlace «Ver en YouTube» funciona y no hay errores de consola; Tab, Enter y Espacio sobre el botón; foco visible; con `prefers-reduced-motion` sin transiciones. El visor se prueba solo con tests hasta que haya imágenes reales.

## Decisiones

- Las de [diseno.md](diseno.md), [diseno-web.md](diseno/diseno-web.md) y [especificacion.md](especificacion.md) siguen vigentes.
- **Vídeos solo de YouTube con facade y dominio `youtube-nocookie.com`, sin API:** minimiza conexiones y dependencias. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`<img>` nativo en lugar de `NgOptimizedImage`:** sin CDN, `srcset` ni SSR no aporta. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Visor con `<dialog>` nativo:** foco, Escape y `::backdrop` sin librerías. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Textos de interfaz de multimedia con claves `multimedia.*` en `shared/ui`:** una sola fuente de las etiquetas comunes. _Candidata a ADR → /agents_wiki/front/ADR.md_

## Documentación

Solo tras implementar y verificar todo:

- `/agents_wiki/front/arquitectura.md`: `shared/ui` pasa a `placeholder`, `imagen`, `youtube-player` y `visor-imagen`; sin `reproductor-video`; `shared/ui` usa `ngx-translate`.
- `/agents_wiki/front/estilos.md`: clases BEM `placeholder__*`, `imagen__*`, `youtube-player__*` y `visor-imagen__*` y la variable `--proporcion`.
- `/agents_wiki/front/diseno.md`: proporciones multimedia, botón de reproducción y visor.
- `/agents_wiki/front/i18n.md`: grupo `multimedia.*`.
- `/agents_wiki/front/datos.md`: contrato `ImagenVisor` y los vídeos como id de YouTube, solo si cambia lo que dice.
- `/agents_wiki/front/glosario.md`: términos Facade de YouTube y Proporción.
- `/agents_wiki/front/ADR.md`: ADR-17 a ADR-20 (abajo).
- `/agents_wiki/index.md`: actualizar la `description` de cada página cuyo contenido cambie.

### ADR propuestos

```markdown
## ADR-17 · Los vídeos se alojan en YouTube y se cargan con facade
**Contexto:** no se almacenan vídeos locales y un iframe de YouTube conecta con servidores de terceros nada más cargarse.
**Decisión:** `youtube-player` muestra una miniatura local y un botón; el iframe de `https://www.youtube-nocookie.com/embed/<id>` se crea solo tras el clic, con el id validado y sin YouTube Data API ni librerías.
**Alternativas descartadas:** MP4 locales, por peso y mantenimiento; iframe directo, porque conecta con YouTube antes de interactuar; miniaturas de `i.ytimg.com`, por la misma razón; la IFrame Player API, que carga un script de terceros sin necesidad justificada.
**Consecuencias:** los errores internos del vídeo no son detectables y el enlace «Ver en YouTube» es la salida; `youtube-nocookie.com` no garantiza por sí solo el cumplimiento normativo y la revisión de privacidad debe decidir el aviso.

## ADR-18 · Las imágenes usan `<img>` nativo y no NgOptimizedImage
**Contexto:** las fotos son locales en `public/images/`, sin CDN ni SSR.
**Decisión:** `imagen` usa `<img>` con `loading`, `decoding` y `fetchpriority` y reserva el espacio con `aspect-ratio`.
**Alternativas descartadas:** `NgOptimizedImage`, porque exige `fill` o ancho y alto fijos y no aporta `srcset` ni preload sin loader ni SSR.
**Consecuencias:** si se añade un CDN o SSR, se reconsidera.

## ADR-19 · El visor de imágenes es un `<dialog>` nativo
**Contexto:** el visor necesita foco, Escape y capa superior, sin librerías.
**Decisión:** `visor-imagen` usa `<dialog>` con `showModal()`, navegación circular, bloqueo de scroll sobre `<html>` y foco devuelto al disparador.
**Alternativas descartadas:** `div` con `role="dialog"` y gestión manual del foco, y Angular Material o CDK, por complejidad y dependencias.
**Consecuencias:** en jsdom `showModal` y `close` se simulan en los tests.

## ADR-20 · Los componentes multimedia traducen sus propios textos de interfaz
**Contexto:** cerrar, anterior, siguiente, ampliar o reproducir se repetirían en cada feature.
**Decisión:** `shared/ui` usa el pipe `translate` con claves `multimedia.*`; los textos de cada feature (alt, título del vídeo) llegan por input.
**Alternativas descartadas:** pasar todas las etiquetas por input, porque cada consumidor repetiría los mismos textos.
**Consecuencias:** `shared/ui` depende de `ngx-translate`, que es una librería y no una capa del proyecto; las claves se mantienen en los dos JSON.
```

## Dudas pendientes

- El id real de un vídeo de YouTube para la comprobación manual de la tarea 9 lo debe facilitar el usuario.
- El texto del aviso de privacidad sobre YouTube queda para una revisión posterior.

## Discrepancias

- Ninguna con los planes anteriores.

## Descartado

- `NgOptimizedImage`, MP4 locales, YouTube Data API, IFrame Player API y miniaturas de `i.ytimg.com`: ver los ADR propuestos.
- Mantener `reproductor-video` junto a `youtube-player`: dos reproductores y uno de ellos sin uso.

## Fuera de alcance

- Hero, nosotros, tarjetas de servicios, galería y patrocinadores definitivos, formulario y contenido multimedia real.
- Instagram, canales de YouTube y obtención automática de vídeos; backend.
- Tests e2e de multimedia y el aviso o consentimiento de privacidad.
- Los modelos definitivos de las features `inicio` y `galeria`.
