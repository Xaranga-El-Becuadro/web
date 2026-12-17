---
type: plan
description: Qué implica la galería: contratos de imagen, youtube-player y visor-imagen, falta de swipe en el visor, ciclo de vida de los vídeos al filtrar, índice del visor con contenido mixto y riesgos del layout.
sources:
  - resource: especificacion.md
---

# Análisis: sección Galería

Analizar el código existente y los contratos de los componentes multimedia para integrar la galería sin duplicar lógica.

## Intención

Antes de diseñar hay que saber qué ofrece ya el shared, qué falta y dónde puede romperse la galería: índice del visor, vídeos activos al filtrar y huecos en la rejilla. Así el diseño reutiliza todo lo posible y solo toca el componente compartido donde es imprescindible.

## Contexto

- [Especificación](especificacion.md).
- Wiki: [diseño](/agents_wiki/front/diseno.md), [arquitectura](/agents_wiki/front/arquitectura.md), [datos](/agents_wiki/front/datos.md), [i18n](/agents_wiki/front/i18n.md).
- Código: `src/app/features/galeria/`, `src/app/shared/ui/` (`componentes/imagen`, `componentes/placeholder`, `componentes/youtube-player`, `dialogos/visor-imagen`, `multimedia.model.ts`), `src/app/features/nosotros/nosotros.ts` (único consumidor actual del visor), `src/app/core/config/redes-sociales.config.ts`.
- La wiki no contradice al código en lo revisado.

## Situación actual

**Galería** (`galeria.ts`): expone `elementos = ELEMENTOS_GALERIA` e importa `TranslatePipe`, `Imagen` y `YoutubePlayer`. La plantilla es una `section.l-section.l-section--alt` con `h2.c-title` y `ul.l-grid.l-grid--3`; un `@switch` por tipo pinta `app-youtube-player [videoId][titulo]` o `app-imagen [alt]` sin `origen`. El modelo actual es `{ id, tipo, origen, claveDescripcion }`. Un único test cuenta los `li`. Los datos: `imagen-1`, `imagen-2` (`origen: null`, `galeria.imagenPendiente`) y `video-1` (`k0BMZufJfhw`, `galeria.videoConcurso`).

**`app-imagen`**: inputs `origen` (nulo → placeholder sin petición), `alt` (obligatorio), `proporcion` (por defecto `16/9`), `ajuste` (`cover`), `prioridad`, `ampliable`; output `ampliar`. El botón de ampliar solo aparece con `ampliable` y la imagen cargada. Carga `lazy`.

**`app-youtube-player`**: inputs `videoId`, `titulo` (obligatorio), `miniatura`, `proporcion`, `autoplay`. Facade: miniatura `hqdefault` de `i.ytimg.com` más botón; el iframe `youtube-nocookie.com` se crea al activar y lleva `allowfullscreen`. Enlace alternativo a YouTube siempre visible. No tiene API para detenerlo: se destruye con el componente. La proporción se pasa por input (`9/16` sin lógica especial).

**`app-visor-imagen`**: inputs `imagenes: ImagenVisor[]` (`origen`, `alt`) e `indice`; output `cerrado`; método `abrir(indice?, disparador?)`. Ya ofrece: navegación circular, flechas de teclado, Escape (evento `cancel` del `<dialog>`), cierre por botón y por clic en el fondo, scroll bloqueado, foco restaurado al disparador y contador «n / total».
Le **faltan**: gestos de deslizamiento (no hay handlers táctiles), estado de carga o error de la imagen ampliada, precarga de la adyacente y un output de cambio de índice. Solo el swipe entra en este plan.

**Config de redes**: `REDES_SOCIALES` con `url: ''` en las cuatro. Ningún componente la usa todavía. No hay icono de Instagram (`public/icons/` solo tiene `.gitkeep`).

**i18n**: `galeria.titulo` = «Galería»/«Galeria» (el título pasa a «En directo»/«En directe»; `nav.galeria` no cambia), `galeria.imagenPendiente`, `galeria.videoConcurso`. Hay un test de paridad de claves en `src/app/core/idioma/i18n-paridad.spec.ts`.

## Datos y entidades implicados

- `ElementoGaleria` = `ImagenGaleria | VideoGaleria`, discriminada por `tipo`. Reutiliza `Proporcion` y `PROPORCIONES` de `multimedia.model.ts`.
- Estado del componente: `filtro` (`'todo' | 'imagen' | 'video'`), `cantidad` (número de elementos visibles).
- Derivados: `filtrados`, `visibles`, `hayMas`, `imagenesVisor` (fotos con `ruta` de `visibles`).
- `RedSocial` de `redes-sociales.config.ts` para Instagram.

## Flujos y casos de uso

1. **Entrada**: filtro «Todo», 4 elementos. Con 7 de prueba aparece «Ver más».
2. **Cambiar de filtro**: `filtro` cambia, `cantidad` vuelve a 4. Con `@for ... track id`, los vídeos que dejan de estar en la lista se destruyen y su iframe desaparece: no queda reproducción en segundo plano. Un vídeo que sigue presente en el nuevo filtro conserva su nodo.
3. **Ver más**: `cantidad += 4`. Los nodos ya renderizados se conservan (mismo `id`), por tanto los reproductores activos no se recrean.
4. **Ampliar una foto**: el visor recibe solo `imagenesVisor()`. El índice de apertura es la posición del `id` pulsado dentro de esa lista, no dentro de `visibles()`. Un placeholder no es ampliable y no entra en la lista.
5. **Swipe en el visor**: deslizar a izquierda/derecha llama a siguiente/anterior (circular).
6. **Instagram**: el bloque se pinta solo si la URL del config no está vacía.
7. **Cambio de idioma**: textos y alts por `translate`; los alts del visor se recalculan con `translate.stream` como en Nosotros.

## Restricciones

- Reglas de capas: `features` no importa de otras features; usa `shared` y `core` ([arquitectura](/agents_wiki/front/arquitectura.md)).
- Textos visibles solo por ngx-translate; sin HTML en traducciones.
- Sin dependencias nuevas, sin YouTube Data API, sin vídeos locales, sin peticiones a rutas inexistentes.
- SCSS en seis capas y BEM (`c-`, `l-`, `g-`); breakpoints de `s01_utilities` (`lg` = 64rem).
- `app-youtube-player` no expone `detener()`: la detención depende de destruir el componente.

## Riesgos

- **Índice del visor erróneo** con vídeos y placeholders intercalados: se calcula por `id` sobre la lista del visor y se prueba con datos mixtos.
- **Vídeo 9:16 en una rejilla de dos columnas** puede desigualar alturas: se alinea al inicio y se reserva la proporción de cada elemento.
- **Elemento impar**: la regla CSS del último impar debe aplicarse solo en `lg` y no cuando el elemento es el único.
- **Swipe frente al scroll vertical y el clic en el fondo**: usar umbral y dominio horizontal, y no emitir cierre tras un arrastre.
- **Título**: `galeria.titulo` cambia de «Galería» a «En directo»; no debe afectar a `nav.galeria`.
- **Retirada de `galeria.imagenPendiente`**: si algo más la usa, el test de paridad o los tests lo detectarán.
- **Cambios sin confirmar en el árbol** (Nosotros, wiki, `es.json`, `ca.json`): editar los JSON puede mezclarse con ellos.

## Decisiones

- **El visor compartido solo se toca para el swipe**: lo demás que pide la spec ya existe; evita ampliar el alcance sobre un componente compartido.
- **El índice del visor se calcula por `id`**: es independiente del intercalado de vídeos.
- **Los vídeos se detienen destruyéndolos con el `@for`**: sin API ni `postMessage` ni dependencias; cumple «no suena en segundo plano».
- **Sin componentes nuevos**: la lógica cabe en `galeria`; no hay una responsabilidad que justifique separarla.

## Dudas pendientes

- Nada.

## Descartado

- Añadir `detener()` a `youtube-player` o usar la IFrame API: innecesario, la destrucción del nodo basta.
- Precarga, zoom o estado de error en el visor: fuera de lo pedido.
- Un componente de filtros o de tarjeta nuevo: sin necesidad real.

## Fuera de alcance

- Cambios en `imagen`, `placeholder` o `youtube-player`.
- Usar el config de redes en otros sitios (pie, contacto).
- Todo lo excluido en la [especificación](especificacion.md).
