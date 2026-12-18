---
description: Catálogo del sistema de diseño de la web con paleta y contraste, tipografías, espaciado, formas, movimiento, breakpoints, altura de la cabecera, clases BEM, hero verde de Inicio, secciones Nosotros, Servicios, Galería y Contacto con su formulario de duración y horas de inicio, su calendario de disponibilidad y componentes multimedia
---

# Sistema de diseño

- La web tiene un único tema oscuro: fondo negro, texto blanco y verde y amarillo como acentos. `color-scheme: dark` hace oscuros también los controles nativos y las barras de scroll. La única excepción es el hero de Inicio, verde (ver «Hero de Inicio»).
- Todos los valores de diseño son CSS Custom Properties de `/src/styles/s03_base/_tokens.scss`; los componentes no escriben colores, espaciados ni radios sueltos. La arquitectura de capas está en [estilos](estilos.md).

## Paleta y contraste

- Corporativos: `--color-primary` (verde `#20e600`, con `-dark` y `-light`) y `--color-secondary` (amarillo `#ffdd00`, con `-dark` y `-light`).
- Neutros: `--color-black`, `--color-neutral-900`, `-800`, `-700`, `-500`, `-300`, `-100` y `--color-white`. Semánticos: `--color-success`, `--color-error`, `--color-warning` y `--color-info`. `--color-error-on-accent` (`#8b0000`) es el rojo del texto y los bordes de error sobre fondos de acento.
- Fondos: `--color-bg-primary` (negro), `--color-bg-secondary` (`neutral-900`), `--color-bg-surface` (`neutral-800`) y `--color-bg-accent` (verde). Textos: `--color-text-primary` (blanco), `--color-text-secondary` (`neutral-300`), `--color-text-inverse` (negro) y `--color-text-accent` (amarillo).
- Bordes y foco: `--color-border` (`neutral-700`) solo como separador decorativo; `--color-border-strong` (`neutral-500`) para los bordes de los controles; `--color-focus` (amarillo) para el anillo de foco.
- El texto blanco no pasa WCAG AA sobre los acentos (de 1,35 a 2,66:1), por eso los fondos de acento llevan texto negro (de 7,89 a 15,59:1). Texto sobre fondos oscuros: blanco de 17,04 a 21:1 y `neutral-300` de 9,07 a 11,18:1.
- Los bordes de control y el foco cumplen 3:1: `neutral-500` da 5,32:1 sobre negro y el foco amarillo, 15,59:1. `--color-border` da 1,66:1 sobre negro, por eso no es borde de control.
- Los placeholders multimedia usan `--color-placeholder-bg` (`neutral-500`) con `--color-text-on-placeholder` (negro, 5,32:1); el texto blanco daría 3,95:1.
- `--color-error` da 2,2:1 sobre el verde y 3,76:1 sobre blanco, por eso no sirve como texto; `--color-error-on-accent` da 5,90:1 sobre el verde y 10,01:1 sobre blanco. El texto negro sobre el verde da 12,38:1 y el placeholder de los controles sobre blanco usa `neutral-700` (12,63:1; `neutral-500` daría 3,95:1).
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

- `c-button`: `__icon`, `--primary` (fondo amarillo, texto negro, resplandor en hover), `--secondary` (negro con borde blanco), `--on-accent` (para fondos verdes: amarillo con texto y borde negros, hover `--color-secondary-dark` sin resplandor y foco negro de 3 px con separación de 2 px) `--dark` (negro con texto blanco, hover `neutral-800`, foco negro de 3 px) y `--lg`. Estados `:hover`, `:active` (baja 1 px), `:focus-visible`, `:disabled` y `[aria-disabled='true']`.
- `c-input`, `c-select` y `c-textarea`: fondo `--color-bg-surface`, borde `--color-border-strong`, `::placeholder` en `--color-text-secondary`, foco con `--color-focus` y resplandor, `--invalid` con `--color-error` y `:disabled`. El modificador `--on-accent` (fondo blanco, texto y borde negros, foco negro de 3 px, `--invalid` con borde grueso `--color-error-on-accent`) es el de los formularios sobre fondo verde.
- `c-title`: Anton en mayúsculas, con `__accent` y `--center`.
- `l-container` (ancho máximo y padding lateral), `l-grid` con `--2` y `--3` desde `md` y `--2-3` (1 columna, 2 desde `md` y 3 desde `lg`), y `l-section` con `--alt` (fondo `--color-bg-secondary`), `--accent` (fondo verde con texto negro) y relleno de `--space-8`, y `--space-9` desde `md`.
- `g-mt-0` a `g-mt-9` y `g-mb-0` a `g-mb-9`, `g-text-center`, `g-text-bold`, `g-text-accent`, `g-visually-hidden`, `g-hidden` y `g-hidden-md-up`.
- `placeholder` (componente Angular) usa `--color-placeholder-bg` para imágenes y vídeos que aún no existen.

## Hero de Inicio

- Es una sección con fondo `--color-bg-accent` (verde) y texto `--color-text-inverse` (negro, 15,59:1), excepción al tema oscuro. Decisión en ADR-21 de [ADR.md](ADR.md).
- Título `h1` en Anton con `clamp(2.75rem, 1rem + 9vw, 7.5rem)`, en dos líneas (`XARANGA` / `EL BECUADRO`) bajo `lg` y en una desde `lg`; la altura es libre, sin `100vh` ni `min-height`.
- Sin decoración: el hero no lleva imágenes decorativas.
- Vídeo: `youtube-player` con el id de `inicio.data.ts`; su miniatura es la que genera YouTube para ese vídeo. El iframe no se crea hasta que el visitante pulsa, pero la miniatura sí se pide a `i.ytimg.com` (ver ADR-17 de [ADR.md](ADR.md)).

## Sección Nosotros

- Fondo negro (sin `l-section--alt`). Bajo `lg`, una columna: título, foto, párrafos y frase. Desde `lg`, dos columnas `11fr 9fr` (≈55/45) centradas en vertical, con foto a la izquierda y texto a la derecha (máximo 60 caracteres por línea).
- Los destacados (`nosotros__destacado`) van en `--color-primary` y negrita; la frase final, en `--color-text-accent`, negrita y `--font-size-h4`.
- La foto usa `imagen` con proporción `grupal` (3/2) y el visor `visor-imagen`; sin foto se ve el placeholder.

## Sección Galería

- Fondo negro (sin `l-section--alt`) y título «En directo». Filtros Todo, Fotografías y Vídeos con el activo en amarillo (`c-button--primary`) y `aria-pressed`.
- Rejilla de una columna y, desde `lg`, dos columnas iguales; el último elemento impar se centra con el ancho de una columna. Muestra 4 elementos y «Ver más» suma 4 más, con «Mostrando X de Y» en una región `aria-live`.
- Cada elemento entra con un fundido breve, sin desplazamiento y sin salpicaduras decorativas.
- Cierra con un bloque centrado con filete verde, `h3`, texto y los botones amarillos de Instagram y TikTok con icono SVG, uno al lado del otro y apilados si no caben; cada botón solo se pinta si hay URL y el bloque, si hay alguna.

## Sección Contacto

- Sección verde (`l-section--accent`) sin imágenes ni salpicaduras, con el título en negro. Bajo `lg`, una columna: título, descripción, calendario, nota de obligatorios, campos, texto informativo y botón. Los campos, por orden, son nombre, tipo de evento, fecha, duración, hora de inicio, localidad y observaciones; van en dos columnas cuando caben dos de al menos 15 rem y en una si no (nombre y tipo, fecha y duración, hora y localidad), y las observaciones, el resumen y la nota ocupan todo el ancho. Desde `lg`, el título ocupa todo el ancho y debajo van dos columnas iguales (`minmax(0, 1fr)`) con el calendario a la izquierda y el formulario a la derecha.
- Duración: un único `select` con la opción «Elige la duración», una opción por cada 10 minutos de 30 min a 5 h («30 min», «40 min», «1 h», «1 h 10 min» … «5 h») y «Más de 5 horas». Un error de duración sin elegir sale bajo el campo; al elegir «Más de 5 horas» aparece además el aviso «Más de 5 horas no se calcula: indica la duración en observaciones, escríbenos por WhatsApp y lo estudiamos» con el botón «Consultar por WhatsApp» (`c-button--dark`).
- Hora de inicio: un `select` con una primera opción «Elige una hora» (o «Buscando horas…» mientras carga) y `optgroup` Madrugada (00:00–05:50), Mañana (06:00–11:50), Tarde (12:00–19:50) y Noche (20:00–23:50), solo con las horas disponibles. Está bloqueado (dentro de un `fieldset` deshabilitado, porque `formControlName` y el atributo `disabled` se pisan) hasta tener fecha y duración válidas y una lista con horas. Un texto de ayuda (`role="status"`) dice qué falta, «Buscando horas…» o cuántas horas hay; el foco no salta al recalcular. Sin poder comprobar la disponibilidad se sustituye por un `input type="time"` con `step="600"` y el aviso «No podemos comprobar la disponibilidad ahora…».
- Avisos: si la hora elegida deja de estar disponible, se vacía y un aviso `role="status"` con icono lo explica. Sin horas para la duración, un recuadro (`contacto__consulta`, borde negro) explica que se estudiarán otras posibilidades y ofrece «Consultar por WhatsApp». Los errores siguen el patrón de icono y texto de los demás campos.
- Resumen (`role="status"`, tras elegir una hora): lista «Fecha · Hora de inicio · Duración · Finalización», con la fecha de fin si acaba otro día, y bajo ella una nota discreta de que la disponibilidad es orientativa y está sujeta a confirmación por parte de la xaranga; esta nota se ve siempre. Todo es texto negro con borde negro sobre el verde, o `--color-error-on-accent` para los avisos (5,90:1).
- Orden de tabulación: fecha, duración y hora; la hora bloqueada se salta.
- Etiquetas visibles sobre cada campo, asterisco oculto para lectores en los obligatorios, y errores bajo el campo con icono, prefijo «Error:» visualmente oculto y `aria-invalid` y `aria-describedby` en el control. Los botones van juntos (`contacto__acciones`: apilados bajo `sm` y 2fr/1fr desde `sm`): «Solicitar presupuesto por WhatsApp» es `c-button--on-accent` (amarillo con borde negro) con icono de WhatsApp en SVG y «Cancelar» es `c-button--dark` (negro) y vacía el formulario.
- Sin teléfono, el aviso `role="alert"` sustituye al texto informativo. Decisión en ADR-30 de [ADR.md](ADR.md).

## Calendario de disponibilidad

- Tarjeta oscura (`--color-bg-secondary`, texto claro) dentro de la sección verde de Contacto: un «disponible» verde no se distinguiría sobre el fondo verde, y el color solo no basta. Decisión en ADR-38 de [ADR.md](ADR.md). No usa tokens nuevos.
- Cabecera con el mes y el año y los botones anterior y siguiente, con `aria-disabled` en el mes actual y en el de 12 meses después; cuadrícula de 6 filas fijas desde el lunes, para que la altura no cambie, con las celdas fuera del mes vacías; leyenda con los seis estados y un aviso permanente de que la disponibilidad es orientativa y sujeta a confirmación.
- Cada día es un botón de al menos 44 px de alto; el ancho depende de la pantalla.

| Estado | Marca | Se puede elegir |
|---|---|---|
| Disponible | borde `--color-success` e icono ✓ | Sí |
| Parcial | borde `--color-warning` e icono ◐ | Sí |
| Ocupado | borde `--color-error` e icono ✕ | No |
| Seleccionado | fondo `--color-secondary`, borde `--color-secondary-light` e icono ● | |
| Pasado (también hoy, desde las 17:51, cuando ya no queda ningún inicio con 6 horas de antelación) | número tachado en `--color-neutral-500`, sin icono | No |
| Desconocido (cargando, con error o sin datos) | borde discontinuo `--color-neutral-300` e icono ? | Sí, con aviso |
| Hoy | anillo `--color-text-primary` y «hoy» en el nombre accesible | según su estado |

- Contraste sobre `--color-bg-secondary` (`#101010`): `--color-success` 8,35:1, `--color-warning` 8,86:1, `--color-error` 5,06:1, `--color-neutral-300` 10,13:1, `--color-neutral-500` (texto del pasado) 4,82:1 y blanco 19,03:1; texto negro sobre `--color-secondary`, 15,59:1.
- Accesibilidad: `role="grid"` con filas y celdas, y un `<button>` por día con `tabindex` itinerante (solo el día activo se tabula). Teclado: flechas (un día o una semana), `Inicio` y `Fin` (lunes y domingo), `RePág` y `AvPág` (mes anterior y siguiente) y `Enter` o `Espacio` (clic nativo). Los días ocupados y pasados llevan `aria-disabled="true"` y siguen siendo enfocables para que el lector anuncie su estado. El nombre accesible es «15 de marzo de 2027, Disponible» (con «hoy» si lo es, y «Seleccionado» en lugar del estado), la celda elegida lleva `aria-selected` y el foco usa `--color-focus`.
- Una región `aria-live="polite"` bajo la cuadrícula explica la fecha elegida, la carga, el error (con el botón «Reintentar») y el cambio de mes. Mientras carga o si falla, ningún día aparece como disponible.
- Mientras el calendario no entra en pantalla, `contacto__calendario-reserva` reserva su altura, con tres alturas medidas según el ancho, para que la página no salte. No hay transiciones ni animaciones.

## Multimedia

- Proporciones (`PROPORCIONES` en `shared/ui/multimedia.model.ts`): `video` y `horizontal` 16/9, `vertical` 9/16, `grupal` 3/2, `servicio` 4/5, `cuadrada` 1/1 y `logotipo` 2/1. El placeholder usa 3/2 si es imagen y 16/9 si es vídeo.
- `placeholder`: caja `--color-placeholder-bg` con icono SVG (`currentColor`) y, si se indican, descripción y dimensiones en `--font-size-small`, todo en `--color-text-on-placeholder`. Sin descripción es decorativo (`aria-hidden`); con ella es `role="img"`. Nunca es interactivo.
- `imagen`: reserva el espacio con la proporción, aparece con un fundido de `--duration-fast` y, si no hay ruta o falla, se ve el placeholder. Si es ampliable y está cargada, un botón transparente cubre la imagen.
- `youtube-player`: miniatura a ancho completo (la de YouTube del vídeo, o la que se indique por input) y botón de reproducción circular `--color-secondary` con triángulo `--color-black` (15,59:1), de 44 px como mínimo y creciente con el contenedor. Sin miniatura (id no válido) o con error de carga, fondo `--color-bg-surface`. El enlace «Ver en YouTube» va debajo, a la derecha, en `--color-text-secondary` subrayado.
- `visor-imagen`: `<dialog>` a pantalla completa con `::backdrop` negro al 85 %, imagen completa con `object-fit: contain`, botones circulares negros de 44 px (cerrar arriba a la derecha, anterior y siguiente centrados) y contador `n / total`, respetando `env(safe-area-inset-*)`. Con una sola imagen no hay navegación. Con varias, un deslizamiento horizontal de al menos 50 px cambia de imagen de forma circular, sin cerrar el visor. Decisión en ADR-26 de [ADR.md](ADR.md).
- Con `prefers-reduced-motion: reduce` desaparecen las transiciones de estos componentes.
