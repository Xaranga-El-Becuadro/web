---
description: Arquitectura SCSS en seis capas, convenciones BEM y tokens de diseño
---

# Estilos

- Todo el SCSS global está en `/src/styles/`, y `/src/styles.scss` lo carga con `@use` en este orden: `s01_utilities`, `s02_vendor`, `s03_base`, `s04_components`, `s05_layouts`, `s06_global`.
- No se usa `@import` de Sass. Cada capa expone su contenido con `@forward` en su `_index.scss`.
- `angular.json` define `stylePreprocessorOptions.includePaths: ["src/styles"]`, así que un SCSS de componente importa las utilidades con `@use 's01_utilities' as u;`.

## Capas

- `s01_utilities`: variables, funciones y breakpoints. No genera CSS ni hay mixins.
- `s02_vendor`: estilos de librerías externas (hoy vacía).
- `s03_base`: fuentes (`_fonts.scss`), reset, tokens (`:root` con CSS Custom Properties), tipografía y estilos base.
- `s04_components`: componentes visuales solo CSS (`c-button`, `c-title`, `c-input`, `c-select`, `c-textarea`).
- `s05_layouts`: distribución de página (`l-container`, `l-grid`, `l-section`).
- `s06_global`: utilidades y modificadores (`g-spacing`, `g-visibility`, `g-text`).

## Convenciones

- BEM con prefijos: `c-` componentes, `l-` layouts, `g-` utilidades; `__` elemento y `--` modificador.
- Los valores de diseño (colores verde, amarillo, negro y blanco, espaciado, tipografía) son tokens `--color-*`, `--space-*`; no se escriben valores sueltos. El catálogo está en [Sistema de diseño](diseno.md).
- Mobile First: los breakpoints se aplican con `@media (min-width: u.breakpoint('md'))`, sin mixins; el movimiento, con `@media (prefers-reduced-motion: ...)`.
- El scroll suave está en `s03_base/_base.scss` solo con `prefers-reduced-motion: no-preference`, junto a `scroll-padding-top: var(--header-height)` para que la cabecera fija no tape las secciones.
- Los estilos propios de un componente viven en su `.scss`, con la encapsulación de Angular. No se usa `!important` salvo necesidad justificada.
- No se usan Angular Material, Bootstrap ni Tailwind.
