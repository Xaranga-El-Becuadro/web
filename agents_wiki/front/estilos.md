---
description: Arquitectura SCSS en seis capas, convenciones BEM, tokens de diseño, estilos de la cabecera y de los componentes multimedia
---

# Estilos

- Todo el SCSS global está en `/src/styles/`, y `/src/styles.scss` lo carga con `@use` en este orden: `s01_utilities`, `s02_vendor`, `s03_base`, `s04_components`, `s05_layouts`, `s06_global`.
- No se usa `@import` de Sass. Cada capa expone su contenido con `@forward` en su `_index.scss`.
- `angular.json` define `stylePreprocessorOptions.includePaths: ["src/styles"]`, así que un SCSS de componente importa las utilidades con `@use 's01_utilities' as u;`.

## Capas

- `s01_utilities`: variables, funciones y breakpoints. No genera CSS ni hay mixins.
- `s02_vendor`: estilos de librerías externas (hoy vacía).
- `s03_base`: fuentes (`_fonts.scss`), reset, tokens (`:root` con CSS Custom Properties), tipografía y estilos base.
- `s04_components`: componentes visuales solo CSS (`c-button` con su variante `--on-accent`, `c-title`, `c-input`, `c-select`, `c-textarea`).
- `s05_layouts`: distribución de página (`l-container`, `l-grid`, `l-section`).
- `s06_global`: utilidades y modificadores (`g-spacing`, `g-visibility`, `g-text`).

## Convenciones

- BEM con prefijos: `c-` componentes, `l-` layouts, `g-` utilidades; `__` elemento y `--` modificador.
- Los valores de diseño (colores verde, amarillo, negro y blanco, espaciado, tipografía) son tokens `--color-*`, `--space-*`; no se escriben valores sueltos. El catálogo está en [Sistema de diseño](diseno.md).
- Mobile First: los breakpoints se aplican con `@media (min-width: u.breakpoint('md'))`, sin mixins; el movimiento, con `@media (prefers-reduced-motion: ...)`.
- El scroll suave está en `s03_base/_base.scss` solo con `prefers-reduced-motion: no-preference`, junto a `scroll-padding-top: var(--header-height)` para que la cabecera fija no tape las secciones.
- `--header-height` es un token responsive: 4 rem y, desde `lg`, 5 rem (`$header-height` y `$header-height-lg` en `s01_utilities/_variables.scss`, aplicado en `s03_base/_tokens.scss`). Lo leen `scroll-padding-top`, `inicio.scss` y la cabecera.
- La cabecera usa `cabecera__marca`, `__logo`, `__nombre`, `__panel`, `__navegacion`, `__lista`, `__enlace` (`--activo`), `__acciones`, `__contratar` y `__menu-boton`, y `cabecera--abierta`. En móvil el panel es un desplegable bajo la cabecera, con `visibility: hidden` cerrado para que sus enlaces no reciban foco; desde `lg` pasa a `display: contents` y el menú queda en línea.
- `inicio` usa `inicio__salpicadura` (`--superior`, `--inferior`), `__contenido`, `__titulo`, `__linea` y `__video`. Las dos `__linea` del título son bloque bajo `lg` y en línea desde `lg`; en la plantilla `&ngsp;` conserva el espacio entre ellas, que Angular elimina por defecto.
- Los componentes multimedia de `shared/ui` usan `placeholder__icono`, `__descripcion` y `__dimensiones`; `imagen__img` (`--cargada`) e `imagen__ampliar`; `youtube-player__marco`, `__miniatura`, `__iframe`, `__reproducir`, `__icono` y `__enlace`; y `visor-imagen__imagen`, `__control` (`--cerrar`, `--anterior`, `--siguiente`), `__icono` y `__contador`.
- `placeholder`, `imagen` y `youtube-player` reciben su proporción como variable CSS `--proporcion` en el host (por ejemplo `16/9`) y reservan el espacio con `aspect-ratio: var(--proporcion)`.
- Los estilos propios de un componente viven en su `.scss`, con la encapsulación de Angular. No se usa `!important` salvo necesidad justificada.
- No se usan Angular Material, Bootstrap ni Tailwind.
