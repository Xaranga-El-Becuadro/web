---
type: plan
description: Aspecto, estados visuales, accesibilidad y responsive de placeholder, imagen, youtube-player y visor de imágenes.
sources:
  - resource: ../diseno.md
---

# Diseño web: componentes multimedia

Describe cómo se ve y se usa cada componente en sus estados, en móvil y en escritorio.

## Intención

Que un hueco multimedia ocupe siempre su sitio final, se distinga de un recurso real sin llamar la atención y sea utilizable con teclado y lector de pantalla. Todo con los tokens del sistema de diseño, sin colores ni medidas sueltas.

## Contexto

- [Diseño](../diseno.md) y [diseño visual de la web](/agents_wiki/front/diseno.md): `--color-placeholder-bg`, `--color-text-on-placeholder`, `--radius-md`, `--space-*`, `--color-focus`, `--color-primary`, `--color-secondary`, `--transition-interactive`.
- [Estilos](/agents_wiki/front/estilos.md): seis capas, BEM, Mobile First, `@media` directo con `u.breakpoint()` (ADR-09).
- Los mockups de `public/temporal/` no incluyen estados multimedia; el criterio visual sale del sistema de diseño.

## Pantallas

### Placeholder

- Caja de ancho 100 % con `aspect-ratio` de `--proporcion` y esquinas `--radius-md`, fondo `--color-placeholder-bg`, contenido en negro `--color-text-on-placeholder` (5,32:1).
- Icono centrado (imagen o vídeo) de tamaño relativo (por ejemplo 3rem, reducido en contenedores pequeños con `clamp`).
- Descripción opcional bajo el icono, centrada y con `--font-size-small`; dimensiones recomendadas opcionales en una segunda línea más discreta.
- Sin hover, sin cursor de acción y sin foco: no es interactivo.

### Imagen

- Contenedor con la proporción y el fondo del placeholder mientras carga; la imagen llena el contenedor con `object-fit` `cover` o `contain` y aparece con un fundido corto (`--duration-fast`) desactivado con `prefers-reduced-motion`.
- Error o sin ruta: se ve el placeholder con la descripción de «imagen no disponible».
- Ampliable: `<button>` que cubre la imagen, con cursor de acción, ligero realce al pasar el ratón y anillo de foco global (`--color-focus`) bien visible; en táctil, toda la imagen es la zona pulsable.

### Youtube-player

- **Sin vídeo:** placeholder de vídeo (16/9 por defecto) con el título como descripción.
- **Facade:** miniatura local a ancho completo con `object-fit: cover` y la proporción del input (por defecto 16/9). Botón de reproducción centrado: círculo sólido `--color-secondary` con triángulo negro `--color-black` (15,59:1), tamaño táctil mínimo de 44 px y crecimiento con el ancho del contenedor; hover con `--color-secondary-dark`; foco con `--color-focus`. Sin miniatura o con error: fondo provisional `--color-bg-surface` con el mismo botón.
- **Enlace «Ver en YouTube»:** discreto, bajo el reproductor, alineado a la derecha, `--font-size-small`, color `--color-text-secondary` con subrayado y `--color-text-primary` al pasar el ratón o enfocar; con indicación textual de que abre otra pestaña. No sustituye al reproductor.
- **Activado:** el iframe ocupa exactamente el contenedor (100 % × 100 %, sin borde) con las mismas esquinas; los controles son los nativos de YouTube y la pantalla completa está permitida. Sin salto de tamaño al activarse.
- Proporciones: 16/9 (por defecto), 9/16 para vídeo vertical y Shorts (el componente no supera el ancho disponible, con `max-width` razonable aplicado por la feature).

### Visor de imágenes

- `<dialog>` a pantalla completa con `::backdrop` negro semitransparente (alrededor del 85 %); sin bordes ni fondo propio en el diálogo.
- Imagen centrada, completa, sin deformar (`object-fit: contain`), con `max-width` y `max-height` dentro del viewport (con `dvh` para móvil).
- Botón cerrar arriba a la derecha; anterior y siguiente a los lados, centrados en vertical, con círculos de contraste suficiente y 44 px mínimos; contador «n / total» accesible. Con una sola imagen no hay botones ni contador.
- Móvil: botones junto a los bordes sin tapar la imagen en exceso; el área exterior sigue cerrando el visor; respeta las áreas seguras (`env(safe-area-inset-*)`).
- Escritorio: márgenes mayores y flechas de teclado.
- Transiciones breves; sin movimiento con `prefers-reduced-motion`.

## Navegación

- Teclado: `Tab` recorre los controles activos del componente; `Enter` y `Espacio` activan botones; en el visor, `Escape` cierra, `←` y `→` navegan y el foco queda atrapado en el diálogo; al cerrar vuelve al elemento que lo abrió.
- Youtube-player: tras pulsar reproducir, el foco pasa al iframe.
- Lector de pantalla: placeholders con descripción se anuncian como imagen; sin descripción son decorativos y se omiten; el botón de reproducir lleva el título del vídeo; el enlace indica que abre en una pestaña nueva; el contador del visor se anuncia con `aria-live="polite"` al cambiar.

## Decisiones

- **Botón de reproducción amarillo con triángulo negro:** usa colores corporativos con contraste sobre cualquier miniatura, sin depender de la imagen.
- **Enlace «Ver en YouTube» bajo el reproductor y discreto:** es una alternativa, no la acción principal.
- **Fondo gris con icono, sin patrones ni texto de «PLACEHOLDER» invasivo:** debe parecerse a lo que será.

## Dudas pendientes

- Nada abierto.

## Discrepancias

- Ninguna con los planes anteriores.

## Descartado

- Pintar rótulos grandes tipo «FOTO AQUÍ» sobre los placeholders: distraen y no se parecen al resultado final.
- Botón de reproducción con el estilo de YouTube (rojo): rompe la paleta corporativa.

## Fuera de alcance

- El diseño de la galería definitiva, el hero y el resto de secciones que usarán estos componentes.
- Efectos de transición entre imágenes del visor y gestos táctiles.
