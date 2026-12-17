---
type: plan
description: Hero verde de la web con título, botón «Pide presupuesto» hacia #contacto, vídeo de YouTube con facade y salpicaduras SVG negras.
sources:
  - resource: /agents_wiki/front/diseno.md
  - resource: /agents_wiki/front/arquitectura.md
---

# Especificación: sección Inicio (Hero)

Primera sección visible, tras la cabecera fija: título, botón de presupuesto y vídeo promocional sobre fondo verde con salpicaduras negras.

## Intención

La web debe abrir con identidad moderna, musical, juvenil y festivalera, fiel al logotipo (verde, salpicaduras negras, acentos amarillos). Hoy `features/inicio` es un esqueleto provisional; se quiere el hero real reutilizando lo hecho en los planes 001 a 004 (sistema de diseño, i18n, cabecera, componentes multimedia) sin duplicar nada.

## Contexto

- Planes previos: `2026-12-14-1221-sistema-diseno`, `1653-internacionalizacion`, `1730-cabecera-navegacion`, `1815-componentes-multimedia`.
- Referencia visual disponible: solo `public/images/logos/logo.png`. Las imágenes de referencia anunciadas no llegaron.
- No existen `public/images/decoracion/*.svg` ni `public/images/inicio/portada-video.webp`, ni id real de vídeo.

## Quién lo usa

Ayuntamientos, comisiones, particulares, empresas y público en general que llegan a la web.

## Requisitos

- Un único `h1` «XARANGA EL BECUADRO», negro, Anton, mayúsculas, centrado, con `clamp()`; una línea en escritorio, dos en móvil (XARANGA / EL BECUADRO).
- Botón «Pide presupuesto» / «Demana pressupost», amarillo, texto negro, flecha, ancla `#contacto`, con hover, active y focus-visible.
- `app-youtube-player` 16:9 bajo el botón: sin id, placeholder gris; con id, facade sin cargar YouTube hasta el clic; reproduce dentro de la web.
- Fondo verde corporativo a todo el ancho con salpicaduras SVG locales en las esquinas, decorativas (`aria-hidden`, sin `pointer-events`).
- Orden vertical: título, botón, vídeo. Altura libre (sin recortes) y compensación de la cabecera fija.
- Mobile First verificado a 320, 375, 425, 768, 1024, 1440 y 1920 px, sin scroll horizontal.
- Textos en `es.json` y `ca.json`; «Xaranga El Becuadro» idéntico en ambos.

## Criterios de aceptación

- [ ] Un solo `h1` con el nombre; en móvil dos líneas y sin desbordamiento a 320 px.
- [ ] El botón enlaza a `#contacto` y el texto cambia con el idioma.
- [ ] Sin id de vídeo se ve el placeholder y no hay `iframe` ni peticiones a YouTube.
- [ ] Las salpicaduras no tapan texto ni bloquean clics y los lectores de pantalla las ignoran.
- [ ] Contraste del botón (borde negro) ≥ 3:1 y texto negro sobre verde 15,59:1.
- [ ] `npm test -- --watch=false` y `npm run build` pasan.

## Decisiones

- **Solo el logo como referencia visual**: no se recibieron las imágenes.
- **Proyecto nuevo**: es una funcionalidad distinta de componentes-multimedia.

## Dudas pendientes

- Id real del vídeo y portada `portada-video.webp`, a aportar por el usuario.
- Texto exacto del título accesible del vídeo.
- Imágenes de referencia no recibidas.

## Descartado

- Nada.

## Fuera de alcance

Quiénes somos, Servicios, Galería, Patrocinadores, formulario de contratación, pie de página, router y cambios en el comportamiento de los componentes multimedia.
