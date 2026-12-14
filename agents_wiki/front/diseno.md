---
description: Catálogo del sistema de diseño de la web con paleta y contraste, tipografías, espaciado, formas, movimiento, breakpoints, altura de la cabecera, clases BEM, hero verde de Inicio y componentes multimedia
---

# Sistema de diseño

- La web tiene un único tema oscuro: fondo negro, texto blanco y verde y amarillo como acentos. `color-scheme: dark` hace oscuros también los controles nativos y las barras de scroll. La única excepción es el hero de Inicio, verde (ver «Hero de Inicio»).
- Todos los valores de diseño son CSS Custom Properties de `/src/styles/s03_base/_tokens.scss`; los componentes no escriben colores, espaciados ni radios sueltos. La arquitectura de capas está en [estilos](estilos.md).

## Paleta y contraste

- Corporativos: `--color-primary` (verde `#20e600`, con `-dark` y `-light`) y `--color-secondary` (amarillo `#ffdd00`, con `-dark` y `-light`).
- Neutros: `--color-black`, `--color-neutral-900`, `-800`, `-700`, `-500`, `-300`, `-100` y `--color-white`. Semánticos: `--color-success`, `--color-error`, `--color-warning` y `--color-info`.
- Fondos: `--color-bg-primary` (negro), `--color-bg-secondary` (`neutral-900`), `--color-bg-surface` (`neutral-800`) y `--color-bg-accent` (verde). Textos: `--color-text-primary` (blanco), `--color-text-secondary` (`neutral-300`), `--color-text-inverse` (negro) y `--color-text-accent` (amarillo).
- Bordes y foco: `--color-border` (`neutral-700`) solo como separador decorativo; `--color-border-strong` (`neutral-500`) para los bordes de los controles; `--color-focus` (amarillo) para el anillo de foco.
- El texto blanco no pasa WCAG AA sobre los acentos (de 1,35 a 2,66:1), por eso los fondos de acento llevan texto negro (de 7,89 a 15,59:1). Texto sobre fondos oscuros: blanco de 17,04 a 21:1 y `neutral-300` de 9,07 a 11,18:1.
- Los bordes de control y el foco cumplen 3:1: `neutral-500` da 5,32:1 sobre negro y el foco amarillo, 15,59:1. `--color-border` da 1,66:1 sobre negro, por eso no es borde de control.
- Los placeholders multimedia usan `--color-placeholder-bg` (`neutral-500`) con `--color-text-on-placeholder` (negro, 5,32:1); el texto blanco daría 3,95:1.
- Cada par nuevo de texto y fondo se comprueba contra estas cifras antes de usarlo.

## Tipografía

- Titulares (`h1` a `h3`, `c-title`): Anton 400 en mayúsculas, `--font-family-heading`, con `letter-spacing: 0.02em` y `--line-height-tight` (1,1). Texto, `h4` a `h6` y botones: Inter, `--font-family-base`, con pesos 400 y 700 y `--line-height-base` (1,5).
- Tamaños: `--font-size-h1` (de 2,5 a 4,5 rem), `-h2` (de 2 a 3 rem) y `-h3` (de 1,5 a 2 rem) fluidos con `clamp()`; `-h4` 1,25 rem, `-h5` 1,125 rem, `-h6` y `--font-size-base` 1 rem, `--font-size-small` 0,875 rem.
- Las fuentes están en `/public/fonts/` y se declaran en `/src/styles/s03_base/_fonts.scss` con `font-display: swap`. Anton va en `anton-latin-400.woff2` e Inter, en un único `inter-latin.woff2` variable de 400 a 700; cada una con su licencia OFL.
- `font-synthesis: none` evita que el navegador deforme Anton, que solo tiene un peso.

## Espaciado, formas y movimiento

- Espaciado de base 4 px: `--space-1` a `--space-9` valen 0,25, 0,5, 0,75, 1, 1,5, 2, 3, 4 y 6 rem.
- Radios: `--radius-sm` 0,25 rem, `--radius-md` 0,5 rem, `--radius-lg` 1 rem y `--radius-full`. No hay sombras negras, que no se ven sobre negro: `--shadow-glow` es un resplandor amarillo al 35 % para hover y foco.
- Movimiento: duraciones `--duration-fast` (150 ms), `-normal` (250 ms) y `-slow` (400 ms), curva `--ease-standard` y `--transition-interactive` (color, fondo, borde, sombra y transform), solo en hover y foco. No hay `@keyframes`.
- Con `prefers-reduced-motion: reduce` las animaciones y transiciones quedan casi nulas, y el scroll suave solo se activa con `no-preference`.

## Breakpoints

- Mobile First, en `/src/styles/s01_utilities/_breakpoints.scss`: `sm` 36 rem, `md` 48 rem, `lg` 64 rem y `xl` 80 rem.
- La cabecera fija mide 4 rem bajo `lg` y 5 rem desde `lg`. Su enlace activo va en `--color-primary` con subrayado; el verde sobre negro supera AA con holgura.
- Una media query se escribe `@media (min-width: u.breakpoint('md'))`, con `@use 's01_utilities' as u;`. No hay mixins.

## Clases

- `c-button`: `__icon`, `--primary` (fondo amarillo, texto negro, resplandor en hover), `--secondary` (negro con borde blanco), `--on-accent` (para fondos verdes: amarillo con texto y borde negros, hover `--color-secondary-dark` sin resplandor y foco negro de 3 px con separación de 2 px) y `--lg`. Estados `:hover`, `:active` (baja 1 px), `:focus-visible`, `:disabled` y `[aria-disabled='true']`.
- `c-input`, `c-select` y `c-textarea`: fondo `--color-bg-surface`, borde `--color-border-strong`, `::placeholder` en `--color-text-secondary`, foco con `--color-focus` y resplandor, `--invalid` con `--color-error` y `:disabled`.
- `c-title`: Anton en mayúsculas, con `__accent` y `--center`.
- `l-container` (ancho máximo y padding lateral), `l-grid` con `--2` y `--3` desde `md`, y `l-section` con `--alt` (fondo `--color-bg-secondary`) y relleno de `--space-8`, y `--space-9` desde `md`.
- `g-mt-0` a `g-mt-9` y `g-mb-0` a `g-mb-9`, `g-text-center`, `g-text-bold`, `g-text-accent`, `g-visually-hidden`, `g-hidden` y `g-hidden-md-up`.
- `placeholder` (componente Angular) usa `--color-placeholder-bg` para imágenes y vídeos que aún no existen.

## Hero de Inicio

- Es una sección con fondo `--color-bg-accent` (verde) y texto `--color-text-inverse` (negro, 15,59:1), excepción al tema oscuro. Decisión en ADR-21 de [ADR.md](ADR.md).
- El amarillo sobre el verde da solo 1,2:1, por eso el botón usa `c-button--on-accent`: el borde negro da más de 3:1 sobre el verde y el foco amarillo del resto de la web no se vería.
- Título `h1` en Anton con `clamp(2.75rem, 1rem + 9vw, 7.5rem)`, en dos líneas (`XARANGA` / `EL BECUADRO`) bajo `lg` y en una desde `lg`; la altura es libre, sin `100vh` ni `min-height`.
- Decoración: dos SVG locales (`/public/images/decoracion/salpicadura-superior.svg` e `-inferior.svg`) como `<img alt="" aria-hidden="true">` en las esquinas superior izquierda e inferior derecha, con `pointer-events: none` y detrás del contenido; la sección recorta lo que sobresale con `overflow: clip` para no crear scroll horizontal. Hoy son manchas grises provisionales; se sustituyen por los definitivos con el mismo nombre, sin tocar código.
- Vídeo: `youtube-player` con la portada `/public/images/inicio/portada-video.webp` (gris 1280×720 provisional). Mientras no haya id en `inicio.data.ts` se ve el placeholder y no se carga YouTube.

## Multimedia

- Proporciones (`PROPORCIONES` en `shared/ui/multimedia.model.ts`): `video` y `horizontal` 16/9, `vertical` 9/16, `grupal` 3/2, `servicio` 4/5, `cuadrada` 1/1 y `logotipo` 2/1. El placeholder usa 3/2 si es imagen y 16/9 si es vídeo.
- `placeholder`: caja `--color-placeholder-bg` con icono SVG (`currentColor`) y, si se indican, descripción y dimensiones en `--font-size-small`, todo en `--color-text-on-placeholder`. Sin descripción es decorativo (`aria-hidden`); con ella es `role="img"`. Nunca es interactivo.
- `imagen`: reserva el espacio con la proporción, aparece con un fundido de `--duration-fast` y, si no hay ruta o falla, se ve el placeholder. Si es ampliable y está cargada, un botón transparente cubre la imagen.
- `youtube-player`: miniatura local a ancho completo y botón de reproducción circular `--color-secondary` con triángulo `--color-black` (15,59:1), de 44 px como mínimo y creciente con el contenedor. Sin miniatura o con error de carga, fondo `--color-bg-surface`. El enlace «Ver en YouTube» va debajo, a la derecha, en `--color-text-secondary` subrayado.
- `visor-imagen`: `<dialog>` a pantalla completa con `::backdrop` negro al 85 %, imagen completa con `object-fit: contain`, botones circulares negros de 44 px (cerrar arriba a la derecha, anterior y siguiente centrados) y contador `n / total`, respetando `env(safe-area-inset-*)`. Con una sola imagen no hay navegación.
- Con `prefers-reduced-motion: reduce` desaparecen las transiciones de estos componentes.
