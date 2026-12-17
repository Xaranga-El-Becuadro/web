---
type: plan
description: Pantallas de la cabecera en móvil y escritorio, estados de menú y de enlace activo, y navegación por anclas según los mockups de public/temporal.
sources:
  - resource: ../diseno.md
---

# Diseño web: cabecera y navegación

Aspecto y comportamiento de la cabecera, según `public/temporal/Mockup web de Xaranga El Becuadro.png` y `Rediseño móvil de Xaranga El Becuadro.png`.

## Intención

Que la cabecera sea reconocible y usable en cualquier ancho, con el botón de contratación siempre accesible.

## Contexto

Los mockups son orientativos: cabecera negra con logo y nombre en Anton mayúsculas, enlaces en blanco, `ES | VAL` con el idioma activo en amarillo y botón amarillo con texto negro. El logo real no existe: se usa un rectángulo gris.

## Pantallas

- **Escritorio (≥1024 px, 80 px de alto):** a la izquierda logo y nombre (enlace a `#inicio`) con un separador vertical; en el centro `NOSOTROS`, `SERVICIOS`, `GALERÍA`; a la derecha `ES | VAL` y el botón `CONTRÁTANOS` (amarillo, texto negro, `#contacto`). Contenido dentro de `l-container`.
- **Móvil (<1024 px, 64 px de alto):** logo, nombre en una o dos líneas si cabe, selector `ES | VAL` y hamburguesa. A 320 px se oculta el nombre si no cabe, sin scroll horizontal.
- **Menú móvil abierto:** panel a ancho completo bajo la cabecera, fondo negro y borde inferior; enlaces en vertical con zona táctil amplia y el botón «Contrátanos» al final. El botón de menú muestra el icono de cierre y su etiqueta pasa de «Abrir menú» a «Cerrar menú».
- **Estados:** enlace activo en verde con subrayado; hover en el color de acento; foco visible con el anillo global; botón con el resplandor de `c-button--primary` en hover.

## Navegación

- Logo y nombre → `#inicio`; Nosotros → `#nosotros`; Servicios → `#servicios`; Galería → `#galeria`; Contrátanos → `#contacto`.
- Scroll suave con CSS y `scroll-padding-top: var(--header-height)`; con `prefers-reduced-motion` el salto es inmediato.
- Patrocinadores no aparece en la cabecera.

## Decisiones

- Las de [diseno.md](../diseno.md).

## Dudas pendientes

- Logo definitivo.
- Si el nombre se muestra en una o dos líneas en móvil, según el logo final.

## Discrepancias

- Nada nuevo.

## Descartado

- Overlay a pantalla completa y lista de seis enlaces.

## Fuera de alcance

- Diseño del hero, del pie y de las secciones de los mockups.
