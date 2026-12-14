---
type: plan
description: Cabecera responsive con navegación por anclas, sección activa, menú móvil accesible, selector de idioma y botón Contrátanos.
sources:
  - resource: /agents_wiki/front/arquitectura.md
  - resource: /agents_wiki/front/estilos.md
  - resource: /agents_wiki/front/diseno.md
  - resource: /agents_wiki/front/i18n.md
---

# Especificación: cabecera y navegación

Ampliar la cabecera fija existente para que sea responsive, resalte la sección visible, tenga menú móvil accesible y ofrezca el acceso a contratación.

## Intención

La web es de una sola página sin router (ADR-01) y la cabecera es la única navegación. Hoy es básica: seis enlaces ocultos bajo `lg`, sin menú móvil, sin botón de contratación ni sección activa. Se quiere una cabecera como la de los mockups de `public/temporal/`, que lleve al visitante a Nosotros, Servicios, Galería o al formulario en un clic, también con teclado, lector de pantalla y móvil.

## Contexto

- Existe `src/app/shared/common/cabecera/` (`cabecera.ts`, `.html`, `.scss`, `.spec.ts`) con `ENLACES_NAVEGACION` de seis anclas y `<app-selector-idioma />`. Se amplía, no se rehace.
- Anclas de `src/app/app.html`: `inicio`, `nosotros`, `servicios`, `galeria`, `patrocinadores`, `contacto`.
- `--header-height` (4rem) está en `s01_utilities/_variables.scss` y `s03_base/_tokens.scss`; lo usan `_base.scss` (`scroll-padding-top`) e `inicio.scss`.
- Selector de idioma accesible ya hecho (ADR-13 de [ADR.md](/agents_wiki/front/ADR.md)). Las claves `nav.*` solo las usa la cabecera.
- `public/images/logos/` está vacío: no hay logotipo.
- Mockups: `public/temporal/Mockup web de Xaranga El Becuadro.png` (escritorio) y `Rediseño móvil de Xaranga El Becuadro.png` (móvil).

## Quién lo usa

Visitantes de la web (ayuntamientos, comisiones, particulares, músicos), en móvil y escritorio, con ratón, teclado o lector de pantalla.

## Requisitos

- **Escritorio (desde 1024 px):** altura de 80 px; izquierda logo y nombre (enlazan a `#inicio`); centro Nosotros, Servicios y Galería; derecha selector `ES | VAL` y botón amarillo «Contrátanos» (`#contacto`). Fondo negro, texto blanco, sección activa en verde, contenido alineado con `l-container`.
- **Móvil:** altura de 64 px; logo, nombre si cabe, selector visible y botón hamburguesa. El menú abierto muestra los enlaces en vertical y el botón de contratación bajo la cabecera; el icono pasa de hamburguesa a cierre.
- **Cierre del menú:** al elegir una opción, al pulsar de nuevo el botón, con Escape, al pulsar fuera y al pasar a escritorio.
- **Navegación:** anclas HTML, sin Angular Router; scroll suave solo con CSS y `prefers-reduced-motion`; cabecera siempre visible sin tapar el inicio de las secciones, con una variable CSS compartida.
- **Sección activa:** `IntersectionObserver` y signal; se actualiza con el menú, el scroll y una URL con ancla; `aria-current="location"` en el enlace activo; observadores liberados al destruir el componente; sin eventos de scroll.
- **i18n:** textos en `es.json` y `ca.json`: Inicio/Inici, Nosotros/Nosaltres, Servicios/Servicis, Galería/Galeria, Contrátanos/Contracta'ns, Abrir menú/Obrir menú, Cerrar menú/Tancar menú y el texto accesible del logo. Sin duplicar la lógica de `Idioma`.
- **Accesibilidad:** `header` y `nav`, enlaces para navegar y botones para acciones, `aria-expanded` y `aria-controls`, foco visible, foco devuelto al botón al cerrar con Escape, enlaces del menú cerrado sin foco, contraste suficiente y texto alternativo del logo.
- **Código:** standalone, `OnPush`, signals, `@if`/`@for`, BEM, seis capas SCSS, sin dependencias nuevas salvo Playwright (ver decisiones).
- **Tests:** unitarios de comportamiento y e2e responsive en 320, 375, 768, 1024, 1440 y 1920 px.

## Criterios de aceptación

- [ ] Logo y nombre enlazan a `#inicio`; Nosotros, Servicios, Galería y Contrátanos a `#nosotros`, `#servicios`, `#galeria` y `#contacto`, y todos los ids existen en `app.html`.
- [ ] A 80 px (≥1024 px) y 64 px (<1024 px) de altura, la cabecera queda fija y ninguna sección queda tapada al navegar por ancla.
- [ ] El menú móvil se abre y se cierra por las cinco vías y el icono cambia.
- [ ] Con el menú cerrado, Tab no llega a sus enlaces; con Escape el foco vuelve al botón.
- [ ] El enlace de la sección visible tiene `aria-current="location"` y color verde, también al cargar con ancla; en Inicio, Patrocinadores y Contacto no hay ninguno activo.
- [ ] `aria-expanded` y la etiqueta del botón reflejan el estado y cambian de idioma.
- [ ] No hay scroll horizontal ni solapes en los seis anchos, en Chromium, Firefox y WebKit.
- [ ] `npm test -- --watch=false`, `npm run build` y `npm run test:e2e` pasan.

## Decisiones

- **Logo provisional gris** (`--color-placeholder-bg`) con `alt` traducido: no hay logotipo y no se inventan assets. Se cambiará cuando se aporte.
- **Menú completo desde `lg` (1024 px)**, hamburguesa por debajo: mantiene el breakpoint actual y evita apretar cinco elementos en tablet.
- **Menú con solo Nosotros, Servicios y Galería**: Inicio sale por el logo y Contacto por el botón; el mockup no muestra Patrocinadores.
- **Sección activa en verde e idioma activo en amarillo**, como el mockup; no se reabre el selector ya hecho.
- **Panel móvil desplegable bajo la cabecera**, sin overlay ni bloqueo de scroll: menos lógica y sin trampa de foco.
- **Playwright en Chromium, Firefox y WebKit** para el responsive: jsdom no calcula layout. _Candidata a ADR → /agents_wiki/front/ADR.md_

## Dudas pendientes

- Logo real: ruta y formato.
- Texto definitivo del `alt` del logo.
- Si Patrocinadores tendrá hueco en la cabecera más adelante.

## Discrepancias

- El encargo cita `001-sistema-diseno` y `002-internacionalizacion`; las carpetas reales son `2026-12-14-1221-sistema-diseno` y `2026-12-14-1653-internacionalizacion`.
- `2026-12-14-1653-internacionalizacion/tareas.md` daba por pendiente integrar el selector en la cabecera, pero ya estaba integrado. Aquí se reutiliza tal cual.

## Descartado

- Overlay a pantalla completa con bloqueo de scroll: más lógica sin ventaja visible en el mockup.
- Mantener los seis enlaces: no caben en 80 px junto al selector y el botón.
- Idioma activo en verde: reabre el selector ya hecho.
- Angular Router: contradice ADR-01.

## Fuera de alcance

- Contenido del hero, secciones Nosotros, Servicios y Galería, formulario de contratación y pie de página.
- Gestión privada.
- Pruebas e2e de otras partes de la web.
