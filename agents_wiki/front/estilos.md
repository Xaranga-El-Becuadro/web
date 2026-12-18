---
description: Arquitectura SCSS en seis capas, convenciones BEM, tokens de diseño, estilos de la cabecera, de la galería, del calendario de Contacto y de los componentes multimedia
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
- `s05_layouts`: distribución de página (`l-container`, `l-grid` con los modificadores `--2`, `--3` y `--2-3`, `l-section`).
- `s06_global`: utilidades y modificadores (`g-spacing`, `g-visibility`, `g-text`).

## Convenciones

- BEM con prefijos: `c-` componentes, `l-` layouts, `g-` utilidades; `__` elemento y `--` modificador.
- Los valores de diseño (colores verde, amarillo, negro y blanco, espaciado, tipografía) son tokens `--color-*`, `--space-*`; no se escriben valores sueltos. El catálogo está en [Sistema de diseño](diseno.md).
- Mobile First: los breakpoints se aplican con `@media (min-width: u.breakpoint('md'))`, sin mixins; el movimiento, con `@media (prefers-reduced-motion: ...)`.
- El scroll suave está en `s03_base/_base.scss` solo con `prefers-reduced-motion: no-preference`, junto a `scroll-padding-top: var(--header-height)` para que la cabecera fija no tape las secciones.
- `--header-height` es un token responsive: 4 rem y, desde `lg`, 5 rem (`$header-height` y `$header-height-lg` en `s01_utilities/_variables.scss`, aplicado en `s03_base/_tokens.scss`). Lo leen `scroll-padding-top`, `inicio.scss` y la cabecera.
- La cabecera usa `cabecera__marca`, `__logo`, `__nombre`, `__panel`, `__navegacion`, `__lista`, `__enlace` (`--activo`), `__acciones`, `__contratar` y `__menu-boton`, y `cabecera--abierta`. En móvil el panel es un desplegable bajo la cabecera, con `visibility: hidden` cerrado para que sus enlaces no reciban foco; desde `lg` pasa a `display: contents` y el menú queda en línea.
- `pie-pagina` usa `__texto` y `__enlace`; `boton-whatsapp` es una sola clase que se apoya en `c-button--primary`.
- `inicio` usa `__contenido`, `__titulo`, `__linea` y `__video`. Las dos `__linea` del título son bloque bajo `lg` y en línea desde `lg`; en la plantilla `&ngsp;` conserva el espacio entre ellas, que Angular elimina por defecto.
- `nosotros` usa `__contenido` (grid de una columna y `11fr 9fr` desde `lg`), `__foto`, `__texto`, `__parrafo`, `__destacado` y `__frase`.
- `servicio` usa `__lista` (rejilla `l-grid--2-3` con `gap` de `--space-6`), `__estilos-titulo`, `__estilos` y `__estilo` (píldora con borde verde y, en las pares, amarillo; sin hover ni cursor). `tarjeta-servicio` usa `__imagen` (recorta con `overflow: hidden` y escala `app-imagen` un 5 % con `@media (hover: hover)`, sin movimiento con `prefers-reduced-motion`), `__nombre` (mayúsculas con filete amarillo) y `__descripcion`; sin borde, fondo ni sombra.
- `contacto` usa `__layout` (una columna y, desde `lg`, dos iguales con el título a todo el ancho), `__texto`, `__titulo`, `__descripcion`, `__calendario`, `__calendario-reserva` (reserva la altura del calendario con alturas medidas por ancho), `__formulario`, `__obligatorios`, `__campos` (dos columnas si caben dos campos de al menos 15 rem y una si no, con `repeat(auto-fit, minmax(…))`), `__campo` (`--completo`), `__grupo` (el `fieldset` de la duración y el que bloquea la hora, sin borde ni relleno), `__duracion` (horas y minutos siempre en dos columnas iguales), `__ayuda`, `__nota`, `__consulta` con `__consulta-texto` (recuadro de borde negro con el aviso y el botón de consulta; `__boton-consulta`), `__resumen` con `__resumen-titulo` y `__resumen-lista`, `__contador`, `__error`, `__aviso`, `__info`, `__icono`, `__acciones` y `__boton`; los controles reutilizan `c-input`, `c-select` y `c-textarea` con `--on-accent`, y los botones `c-button--on-accent` (enviar) y `c-button--dark` (cancelar).
- `calendario` (`features/contacto/calendario/`) usa `__cabecera`, `__mes`, `__nav`, `__cuadricula`, `__fila`, `__cabecera-dia`, `__dia` con los modificadores `--disponible`, `--parcial`, `--ocupado`, `--desconocido`, `--pasado`, `--seleccionado` y `--hoy`, `__icono`, `__estado`, `__mensaje`, `__leyenda` (con `__leyenda-item`) y `__aviso`. El color de cada estado se aplica con la variable `--c` y la leyenda reutiliza las clases de `__dia`, de modo que su CSS queda muy por debajo del aviso de 4 kB por componente.
- `galeria` usa `__filtros`, `__filtro` (reutiliza `c-button`, con `c-button--primary` el activo), `__vacio`, `__lista` (una columna y dos iguales desde `lg`), `__item` (fundido de entrada de `--duration-normal`, desactivado con `prefers-reduced-motion`; en `lg` el último impar ocupa toda la fila con el ancho de una columna), `__pie`, `__mas`, `__anuncio`, `__redes` con `-titulo`, `-texto` y `-botones`, y `__red-boton` y `__red-icono` (uno por red social).
- Los componentes multimedia de `shared/ui` usan `placeholder__icono`, `__descripcion` y `__dimensiones`; `imagen__img` (`--cargada`) e `imagen__ampliar`; `youtube-player__marco`, `__miniatura`, `__iframe`, `__reproducir`, `__icono` y `__enlace`; `tiktok-player` con los mismos elementos (su host tiene `max-inline-size: 18rem` y se centra); y `visor-imagen__imagen`, `__control` (`--cerrar`, `--anterior`, `--siguiente`), `__icono` y `__contador`; el contenedor del visor lleva `touch-action: pan-y` para que el deslizamiento horizontal sea suyo y el vertical siga siendo scroll.
- `placeholder`, `imagen` y `youtube-player` reciben su proporción como variable CSS `--proporcion` en el host (por ejemplo `16/9`) y reservan el espacio con `aspect-ratio: var(--proporcion)`.
- Los estilos propios de un componente viven en su `.scss`, con la encapsulación de Angular. No se usa `!important` salvo necesidad justificada.
- No se usan Angular Material, Bootstrap ni Tailwind.
