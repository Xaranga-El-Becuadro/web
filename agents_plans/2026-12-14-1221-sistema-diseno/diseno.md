---
type: plan
description: Diseño del sistema de diseño: valor de cada token, ficheros de estilos que cambian o se crean, estilos de cada componente y layout, fuentes autoalojadas y documentación en la wiki.
sources:
  - resource: analisis.md
---

# Diseño: sistema de diseño

Fija el contenido exacto de cada fichero de `src/styles/`, las fuentes y la página de la wiki, para aplicarlos sin más decisiones.

## Intención

El análisis decide qué se hace; este diseño dice cómo queda cada pieza. El objetivo es sustituir los tokens provisionales por el sistema nuevo (paleta corporativa, tema oscuro, sin mixins) y que cada componente y estilo global use solo tokens, cumpliendo AA, sin cambiar la estructura de las secciones.

## Contexto

- [analisis.md](analisis.md) y [especificacion.md](especificacion.md).
- Estilos actuales: `/src/styles/` y [/agents_wiki/web/estilos.md](/agents_wiki/web/estilos.md). Si el plan `rellenar-agentes` ya ha renombrado `web/` a `front/`, las rutas de la wiki usan `front/`.
- Componentes Angular con estilos propios que usan tokens: `cabecera`, `pie-pagina`, `selector-idioma`, `boton-whatsapp`, `placeholder`, `reproductor-video`, `visor-imagen`, `tarjeta-servicio`, `patrocinador`, `contacto`.

## Visión general

Orden de trabajo, de abajo arriba:

1. Fuentes en `public/fonts/` y `_fonts.scss`.
2. Capa `s01_utilities`: sin mixins; variables y funciones.
3. Capa `s03_base`: tokens, tipografía y base.
4. Componentes `s04`, layouts `s05` y globales `s06`.
5. Estilos de los componentes Angular que usaban tokens antiguos.
6. Página `diseno.md` en la wiki y actualización de `estilos.md` e `index.md`.
7. Búsqueda final de tokens y `@include` antiguos.

## Cambios en datos

### Fuentes

- Descarga directa, una vez, de los `.woff2` del subconjunto `latin` (cubre castellano y valenciano, incluida la `l·l`): `anton-latin-400.woff2`, `inter-latin-400.woff2` e `inter-latin-700.woff2`, en `public/fonts/`, con `anton-OFL.txt` e `inter-OFL.txt`. Sin paquete npm.
- `s03_base/_fonts.scss` (nuevo, `@forward` en `s03_base/_index.scss`): tres `@font-face` con `font-display: swap` y `src: url('/fonts/<archivo>.woff2') format('woff2')`.

### `s01_utilities`

- Se borra `_mixins.scss` y su `@forward` en `_index.scss`.
- Se conservan `_variables.scss`, `_breakpoints.scss` (`sm 36rem`, `md 48rem`, `lg 64rem`, `xl 80rem`) y `_functions.scss` (`rem()` y `breakpoint()`).
- Los cuatro `@include` pasan a:
  - `@media (min-width: u.breakpoint('md')) { ... }` en `l-grid`, y `breakpoint('lg')` en `cabecera.scss` y `breakpoint('md')` en `.g-hidden-md-up`;
  - `@media (prefers-reduced-motion: no-preference)` y `@media (prefers-reduced-motion: reduce)` en `_base.scss`.

### `s03_base/_tokens.scss` (`:root`)

- `color-scheme: dark`.
- **Paleta**: la facilitada por el usuario, sin cambios, más tres derivados: `--color-border-strong: var(--color-neutral-500)`, `--color-focus: var(--color-secondary)` y `--color-text-on-placeholder: var(--color-text-inverse)`. Se eliminan los colores antiguos (`--color-green`, `--color-yellow`, `--color-grey`, `--color-grey-dark`, `--color-bg`, `--color-text`, `--color-error` antiguo, etc.).
- **Tipografía**:
  - `--font-family-heading: 'Anton', Impact, 'Arial Narrow', sans-serif`; `--font-family-base: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.
  - `--font-weight-regular: 400`, `--font-weight-bold: 700`; `--line-height-tight: 1.1`, `--line-height-base: 1.5`.
  - Tamaños: `--font-size-h1: clamp(2.5rem, 1.6rem + 3.6vw, 4.5rem)`, `--font-size-h2: clamp(2rem, 1.4rem + 2.4vw, 3rem)`, `--font-size-h3: clamp(1.5rem, 1.2rem + 1.2vw, 2rem)`, `--font-size-h4: 1.25rem`, `--font-size-h5: 1.125rem`, `--font-size-h6: 1rem`, `--font-size-base: 1rem`, `--font-size-small: 0.875rem`.
- **Espaciado** (`--space-1` a `--space-9`): 0,25, 0,5, 0,75, 1, 1,5, 2, 3, 4 y 6 rem (4, 8, 12, 16, 24, 32, 48, 64 y 96 px). Correspondencia con el antiguo: `--space-1`→`--space-1`, `--space-2`→`--space-2`, `--space-3`→`--space-4`, `--space-4`→`--space-5`, `--space-5`→`--space-6`, `--space-6`→`--space-7`.
- **Formas**: `--radius-sm: 0.25rem`, `--radius-md: 0.5rem`, `--radius-lg: 1rem`, `--radius-full: 9999px`; `--shadow-glow: 0 0 1rem color-mix(in srgb, var(--color-secondary) 35%, transparent)`.
- **Movimiento**: `--duration-fast: 150ms`, `--duration-normal: 250ms`, `--duration-slow: 400ms`, `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`, `--transition-interactive: color, background-color, border-color, box-shadow, transform` con `var(--duration-fast) var(--ease-standard)`.
- **Layout**: se mantienen `--header-height`, `--container-max-width` y `--container-padding` (este último con `var(--space-4)`).

### `s03_base/_typography.scss`, `_base.scss` y `_reset.scss`

- `body`: `font-family` base, color `--color-text-primary`, fondo `--color-bg-primary`, `font-synthesis: none`.
- `h1`–`h3`: Anton, peso 400, mayúsculas, `letter-spacing: 0.02em`, `line-height: var(--line-height-tight)`, tamaños `--font-size-h1` a `h3`. `h4`–`h6`: Inter 700 y sus tamaños. `small`: `--font-size-small`.
- `:focus-visible`: `outline: 3px solid var(--color-focus); outline-offset: 2px`.
- `_base.scss`: `scroll-padding-top` como ahora y `scroll-behavior: smooth` solo dentro de `@media (prefers-reduced-motion: no-preference)`; con `reduce`, animaciones y transiciones casi nulas.
- `_reset.scss` no cambia.

### `s04_components`

| Componente | Diseño |
|---|---|
| `c-button` | Base: Inter 700, padding `--space-3` `--space-5`, radio `--radius-md`, borde 2 px, `transition: var(--transition-interactive)`. `--primary`: fondo `--color-button-primary-bg`, texto `--color-button-primary-text`, hover con `--color-button-primary-hover` y `--shadow-glow`. `--secondary`: fondo `--color-button-secondary-bg`, texto `--color-button-secondary-text`, borde `--color-text-primary`, hover `--color-button-secondary-hover`. `--lg`: padding `--space-4` `--space-6` y `--font-size-h5`. Estados: `:active` baja 1 px (`translateY(1px)`), `:focus-visible` por el global, `:disabled` y `[aria-disabled='true']` con opacidad 0,5, `cursor: not-allowed` y sin glow |
| `c-title` | Anton, mayúsculas, color `--color-text-primary`; el tamaño lo da el nivel (`h1`, `h2`, `h3`). `__accent` con `--color-text-accent`; `--center` |
| `c-input`, `c-select`, `c-textarea` | Fondo `--color-bg-surface`, texto `--color-text-primary`, borde 2 px `--color-border-strong`, radio `--radius-md`, padding `--space-2` `--space-3`. `::placeholder` en `--color-text-secondary`. `:focus-visible`: borde `--color-focus` y `--shadow-glow`. `--invalid`: borde `--color-error`. `:disabled`: opacidad 0,5 |

### `s05_layouts` y `s06_global`

- `l-container`: sin cambios de nombre; padding lateral `--container-padding`.
- `l-grid`: `gap: var(--space-5)`; `--2` y `--3` desde `u.breakpoint('md')` con `@media` directo.
- `l-section`: `padding-block: var(--space-8)`, y `var(--space-9)` desde `u.breakpoint('md')`; `--alt` con fondo `--color-bg-secondary`.
- `g-spacing`: `g-mt-0`, `g-mb-0` y un bucle `@for $i from 1 through 9` que genera `g-mt-$i` y `g-mb-$i` con `--space-$i`.
- `g-text`: `g-text-center`, `g-text-bold` y `g-text-accent` (`--color-text-accent`).
- `g-visibility`: `g-visually-hidden`, `g-hidden` y `g-hidden-md-up` con `@media` directo.

### Estilos de componentes Angular

- `cabecera`: fondo `--color-bg-primary`, `border-bottom: 1px solid var(--color-border)`, logo y enlace activo en `--color-text-accent`; `@media (min-width: u.breakpoint('lg'))` directo.
- `selector-idioma`: borde `--color-text-primary`; opción activa con fondo `--color-secondary` y texto `--color-text-inverse`.
- `pie-pagina`: fondo `--color-bg-secondary`, borde superior `--color-border`, enlace en `--color-text-accent`.
- `boton-whatsapp`: pasa a `c-button c-button--primary`, ya existente; sin cambios de estructura.
- `placeholder`: fondo `--color-placeholder-bg`, texto `--color-text-on-placeholder`, radio `--radius-md`.
- `reproductor-video` y `visor-imagen`: fondo `--color-bg-primary` y radios con tokens; el visor mantiene su capa semitransparente.
- `tarjeta-servicio`: fondo `--color-bg-surface`, borde `--color-border`, radio `--radius-md`.
- `patrocinador` y `contacto`: texto secundario con `--color-text-secondary` y espaciado con la escala nueva.
- Todos usan los nombres nuevos de espaciado según la tabla de correspondencia.

### Wiki

- Página nueva `/agents_wiki/web/diseno.md` (o `front/`), con `description` y la misma frase en `index.md`: paleta y pares de contraste (resumen de la tabla del análisis), tipografías y escala, escala de espaciado, formas, movimiento, breakpoints y tabla de clases BEM por componente.
- `estilos.md`: quitar los mixins, añadir `_fonts.scss` en `s03_base` y enlazar a `diseno.md`.
- `index.md`: línea de `diseno.md` en la sección de la parte.

## Anexos

Sin anexo de diseño web: no cambian pantallas ni navegación, solo estilos.

## Decisiones

- **Sin anexo `diseno-web.md`**: no hay pantallas nuevas.
- **Fuentes por descarga directa del subconjunto `latin`, con sus licencias OFL, sin paquete npm**: menos dependencias y sin red en producción.
- **Inter con dos pesos estáticos (400 y 700)**: cubre el uso con peso mínimo.
- **Espaciado `--space-1` a `--space-9` por paso**, con tabla de correspondencia para el antiguo.
- **`h1`–`h3` en Anton y `h4`–`h6` en Inter 700**: Anton solo en titulares grandes, donde se lee bien en mayúsculas.
- **Un solo bloque de tokens en `_tokens.scss`, más `_fonts.scss`**: se mantiene la estructura de capas.
- **`color-scheme: dark`**: hace que los controles nativos y las barras de scroll sean oscuros.
- **Documentación en `diseno.md` y `estilos.md` para la arquitectura**: separa el catálogo de la explicación de capas.
- _Candidata a ADR → /agents_wiki/web/ADR.md_: tema oscuro único (sin modo claro).
- _Candidata a ADR → /agents_wiki/web/ADR.md_: sin mixins; `@media` directo con `breakpoint()`.
- _Candidata a ADR → /agents_wiki/web/ADR.md_: bordes de controles y texto de placeholder elegidos por contraste (`--color-border-strong`, `--color-text-on-placeholder`).
- _Candidata a ADR → /agents_wiki/web/ADR.md_: fuentes autoalojadas en `public/fonts/`, sin CDN.

## Dudas pendientes

- Opacidad exacta del resplandor (35 %) y duraciones: se confirman con las pantallas reales.
- Si `@media (min-width: u.breakpoint('md'))` compila sin interpolación con la versión de Sass del proyecto; si no, se usa `#{}`.
- Que `/fonts/...` sea válido en el despliegue final (raíz del dominio en Cloudflare Pages).

## Discrepancias

- El análisis deja abierta la página de la wiki: aquí se decide una página nueva `diseno.md`. Afecta a [analisis.md](analisis.md).
- El análisis dice «nombres de los tokens de espaciado se fijan en el diseño»: aquí se fijan `--space-1` a `--space-9`. Afecta a [analisis.md](analisis.md).
- El análisis escribe las rutas de la wiki con `web/`; si el plan `rellenar-agentes` ya renombró a `front/`, se usa `front/`. Afecta a [analisis.md](analisis.md) y [especificacion.md](especificacion.md).

## Descartado

- Paquete `@fontsource` para las fuentes: añade dependencias npm.
- Inter variable: archivo mayor que dos pesos estáticos.
- Espaciado nombrado por píxeles: nombres más largos sin ventaja clara.
- Ampliar `estilos.md` con el catálogo: mezcla arquitectura y catálogo en una página.
- Precarga de fuentes con `<link rel="preload">`: optimización que se evalúa más adelante.

## Fuera de alcance

- Rediseñar las secciones (inicio, nosotros, servicios, galería, patrocinadores y contacto).
- Componentes `c-card`, `c-link`, `c-field` y `c-badge`.
- `@keyframes` y animaciones definitivas.
- Logotipo e imágenes.
- Formulario de contratación y menú móvil.
