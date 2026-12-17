---
type: plan
description: Qué implica el sistema de diseño: situación actual de los estilos, decisiones de tipografía, tokens, espaciado, botones y formas, y resultado de la comprobación de contraste AA de la paleta.
sources:
  - resource: especificacion.md
---

# Análisis: sistema de diseño

Concreta qué hay hoy en `src/styles/`, qué hay que cambiar para cumplir la especificación y las decisiones de diseño que la fijan.

## Intención

La especificación pide los quince puntos del sistema de diseño con la paleta corporativa del usuario, tema oscuro único y sin mixins. Este análisis fija las decisiones que faltaban (fuentes, escalas, variantes de botón, formas, animaciones) y comprueba que la paleta cumple WCAG AA, para que el diseño sea mecánico de escribir y no deje que el contraste se arregle al final.

## Contexto

- Especificación: [especificacion.md](especificacion.md).
- Estado actual de los estilos: [/agents_wiki/web/estilos.md](/agents_wiki/web/estilos.md).
- Contraste calculado con la fórmula WCAG 2.x sobre los colores de la paleta (agente de solo lectura).
- Las fuentes elegidas, Anton e Inter, tienen licencia SIL Open Font License, que permite alojarlas en el propio sitio.

## Situación actual

- `s01_utilities`: `_variables.scss`, `_breakpoints.scss` (mapa `sm 36rem`, `md 48rem`, `lg 64rem`, `xl 80rem`), `_functions.scss` (`rem()` y `breakpoint()`) y `_mixins.scss` (`mq`, `motion-safe`, `motion-reduce`).
- `@include` en cuatro sitios: `s03_base/_base.scss` (dos), `s05_layouts/_l-grid.scss`, `s06_global/_g-visibility.scss` y `shared/common/cabecera/cabecera.scss`.
- `s03_base/_tokens.scss`: tokens provisionales (`--color-green`, `--color-yellow`, `--color-grey`, `--space-1` a `--space-6`, `--radius`, etc.) y tipografía del sistema.
- Cinco componentes en `s04_components/`: `c-button`, `c-title`, `c-input`, `c-select` y `c-textarea`, con tokens antiguos.
- 62 usos de tokens de color o `@include` repartidos en 18 `.scss`, entre estilos globales y componentes (`cabecera`, `pie-pagina`, `selector-idioma`, `placeholder`, `reproductor-video`, `tarjeta-servicio`, `patrocinador`).
- `public/fonts/` está vacía (solo `.gitkeep`).
- El tema actual es claro (fondo blanco, cabecera y pie negros).

## Datos y entidades implicados

Tokens y su resolución, según las decisiones:

| Grupo | Decisión |
|---|---|
| Colores | La paleta facilitada, sin cambios. Se añaden tres derivados del contraste: `--color-border-strong` (`neutral-500`) para bordes de campos, `--color-focus` (`secondary`) para el anillo de foco y `--color-text-on-placeholder` (`text-inverse`) |
| Familias | `--font-family-heading`: Anton (peso 400, mayúsculas). `--font-family-base`: Inter (400 y 700) |
| Escala tipográfica | Fluida con `clamp()`: `h1` de 2,5 a 4,5 rem, `h2` de 2 a 3 rem, `h3` de 1,5 a 2 rem, `h4` 1,25 rem, párrafo 1 rem y pequeño 0,875 rem |
| Espaciado | Base 4 px: 4, 8, 12, 16, 24, 32, 48, 64 y 96 px como `--space-*` (nombres se fijan en el diseño) |
| Breakpoints | Se mantienen 36, 48, 64 y 80 rem como variables SCSS |
| Radios | `--radius-sm` 4 px, `--radius-md` 8 px, `--radius-lg` 16 px y `--radius-full` |
| Sombras | `--shadow-glow`: resplandor sutil del amarillo a baja opacidad, para hover y foco. Sin sombras negras |
| Transiciones | Duraciones 150, 250 y 400 ms y una curva estándar, solo en hover y foco; sin `@keyframes` |

Correspondencia de los tokens antiguos: `--color-green` → `--color-primary`, `--color-yellow` → `--color-secondary`, `--color-grey` y `--color-grey-dark` → neutros, `--color-bg` → `--color-bg-primary`, `--color-text` → `--color-text-primary`, `--radius` → `--radius-md`, y el espaciado antiguo se remapea al nuevo según la tabla del diseño.

Ficheros nuevos: `s03_base/_fonts.scss` (`@font-face`) y los `.woff2` en `public/fonts/` con sus licencias. Ficheros que desaparecen: `s01_utilities/_mixins.scss`.

## Flujos y casos de uso

- Un componente importa utilidades con `@use 's01_utilities' as u;` y escribe `@media (min-width: u.breakpoint('md')) { ... }` sin mixins.
- La preferencia de movimiento se escribe directamente con `@media (prefers-reduced-motion: reduce)`.
- Un desarrollador consulta la página de la wiki del sistema para elegir tokens y clases.

## Restricciones

- Sin mixins, ni `@import` de Sass; `@use` y `@forward` en las seis capas.
- Fuentes autoalojadas en `.woff2`, con `font-display: swap`, sin CDN externo.
- Anton solo tiene un peso: se desactiva la síntesis de negrita (`font-synthesis: none`) para que no se vea deformada.
- Contraste AA en pares de texto, y 3:1 en bordes de controles y anillo de foco.
- Mobile First y BEM (`c-`, `l-`, `g-`); sin `!important` salvo necesidad justificada.
- `anyComponentStyle` limita cada `.scss` de componente a 4 kB de aviso y 8 kB de error.

## Riesgos

- Renombrar tokens y remapear el espaciado toca 18 ficheros: un valor antiguo olvidado cambia el aspecto sin avisar. Se mitiga con la tabla de correspondencia y una búsqueda final de los nombres antiguos.
- El texto blanco sobre `--color-primary` o `--color-secondary` no es legible (ver contraste): los botones y bloques de acento deben usar texto negro.
- Anton en mayúsculas puede dificultar la lectura de frases largas: se limita a titulares.
- Los `.woff2` de Anton e Inter hay que descargarlos y revisar su licencia; sin conexión no se pueden obtener.
- El tema oscuro cambia el aspecto de componentes ya hechos (`tarjeta-servicio`, `patrocinador`, `reproductor-video`), aunque no se rediseñan sus secciones.

## Resultado del contraste (AA: 4,5:1 texto normal, 3:1 texto grande y elementos de interfaz)

| Par (texto sobre fondo) | Ratio | Resultado |
|---|---|---|
| Blanco sobre negro / `neutral-900` / `neutral-800` | 21,00 / 19,03 / 17,04 | Pasa |
| `neutral-300` sobre negro / `neutral-900` / `neutral-800` | 11,18 / 10,13 / 9,07 | Pasa |
| Negro sobre `primary` / `secondary` / `secondary-dark` / `primary-dark` | 12,38 / 15,59 / 12,53 / 7,89 | Pasa |
| `primary` y `secondary` sobre negro | 12,38 / 15,59 | Pasa |
| Blanco sobre `primary` / `secondary` / `primary-dark` / `secondary-dark` | 1,70 / 1,35 / 2,66 / 1,68 | **Falla** |
| `error` / `info` sobre `neutral-800` | 4,53 / 4,63 | Pasa (justo) |
| `success`, `warning` sobre negro y `neutral-800` | de 7,48 a 9,78 | Pasa |
| `neutral-700` (`--color-border`) sobre negro / `neutral-800` | 1,66 / 1,35 | **Falla como borde de control** (válido solo como separador decorativo) |
| `neutral-500` sobre negro | 5,32 | Pasa (borde de campo) |
| Blanco sobre `neutral-500` (placeholder) | 3,95 | Falla texto normal; pasa solo en texto grande |
| Negro sobre `neutral-500` (placeholder) | 5,32 | Pasa |
| `neutral-300` sobre `neutral-500` | 2,10 | **Falla** |

## Decisiones

- **Fuentes: Anton (titulares) e Inter (texto)**: Anton da carácter festivalero y Inter es muy legible en pantalla; ambas con licencia abierta.
- **Escala tipográfica fluida con `clamp()`**: se adapta a todas las pantallas sin saltos por breakpoint.
- **Espaciado de base 4 px con nueve pasos hasta 96 px**: cubre el espaciado entre secciones.
- **Breakpoints sin cambios (36, 48, 64 y 80 rem)**: ya cubren móvil grande, tablet, portátil y escritorio.
- **Botones: primario (fondo `secondary`, texto negro), secundario (negro con borde blanco), tamaños `md` y `lg`**: un secundario negro sobre fondo negro necesita borde para verse; el texto blanco no pasa sobre los acentos.
- **Animaciones: solo tokens y transiciones de hover y foco**: lo básico, sin `@keyframes`. Sustituye al fade-in de la especificación.
- **Radios 4, 8 y 16 px más `full`; resplandor sutil en lugar de sombra**: las sombras negras no se ven sobre negro.
- **Bordes de controles con `--color-border-strong`** y **placeholders con texto negro**: los pares originales no pasan AA. _Candidata a ADR → /agents_wiki/web/ADR.md_
- **Foco visible con anillo de `--color-secondary`**: 15,59:1 sobre negro.
- **Se conservan `rem()` y `breakpoint()` y se eliminan los mixins**: las funciones sirven para `@media` directo.

## Dudas pendientes

- Tamaños exactos de la escala fluida y nombres de los tokens de espaciado: se fijan en el diseño.
- Pesos de Inter (se propone 400 y 700) y si se sirve en un `.woff2` variable o en dos estáticos.
- De dónde se obtienen los `.woff2` sin añadir una dependencia innecesaria: descarga directa de las fuentes o paquete `@fontsource`. Se decide en el diseño.
- Página de la wiki del sistema: `/agents_wiki/web/diseno.md` o ampliar `estilos.md`.

## Discrepancias

- La especificación pide «transiciones y animaciones básicas»; aquí se acuerda solo transiciones, sin `@keyframes`. Afecta a [especificacion.md](especificacion.md) (criterio de transiciones y animaciones).
- La especificación habla de ajustar el uso de la paleta si algún par no pasa AA: se confirma que fallan los pares de blanco sobre los acentos, `neutral-700` como borde de control y `neutral-300` sobre `neutral-500`. Afecta a [especificacion.md](especificacion.md).
- La arquitectura de `s03_base` listaba cuatro ficheros; se añade `_fonts.scss`. Afecta a [/agents_wiki/web/estilos.md](/agents_wiki/web/estilos.md).

## Descartado

- Bebas Neue y Archivo Black (titulares) y Poppins y DM Sans (texto): menos adecuadas que Anton e Inter para el carácter y la legibilidad buscados.
- Escala tipográfica fija por breakpoint o sin cambios: saltos bruscos o poco adaptable.
- Espaciado base 8 px o la escala actual: menos pasos finos o sin espacio para entre secciones.
- Variante de botón verde `accent`: no se pide; se hace en un plan posterior si hace falta.
- Sombras negras clásicas y ausencia de sombras: poco efecto sobre negro o aspecto plano.
- `@keyframes` (fade-in y slide-up): se dejan fuera para mantener el sistema básico.
- Fuentes desde el CDN de Google: el requisito es alojarlas en `public/fonts/`.

## Fuera de alcance

- Rediseñar las secciones (inicio, nosotros, servicios, galería, patrocinadores y contacto).
- Componentes `c-card`, `c-link`, `c-field` y `c-badge`.
- Animaciones definitivas y `@keyframes`.
- Logotipo e imágenes.
- Formulario de contratación y menú móvil.
