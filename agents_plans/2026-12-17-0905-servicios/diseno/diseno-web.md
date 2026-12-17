---
type: plan
description: Qué muestra la sección Servicios en pantalla (título, rejilla de tarjetas 4:5 y estilos musicales) y cómo se comporta de 320 a 1920 px, con la navegación #servicios.
sources:
  - resource: ../diseno.md
---

# Diseño web: sección Servicios

Describe lo que se ve y cómo responde la sección Servicios, entre Nosotros y Galería.

## Intención

Una sección moderna y festivalera, sobre fondo negro, que se lea bien en móvil y deje claro qué eventos cubre la xaranga y qué estilos toca, sin parecer una lista de botones.

## Contexto

- Cadena: [diseño](../diseno.md). Tokens y breakpoints en [diseño de la web](/agents_wiki/front/diseno.md): `sm` 576 px, `md` 768 px, `lg` 1024 px.
- Referencia de jerarquía: título de [Nosotros](/agents_wiki/dominio/nosotros.md) (`h2.c-title`).

## Pantallas

### Sección Servicios (`#servicios`)

- Fondo negro. `h2` «¿Qué hacemos?» / «Què fem?» en blanco, mayúsculas y tipografía de títulos (`c-title`).
- Rejilla de tarjetas bajo el título:
  - Menos de 768 px: 1 columna, foto a todo el ancho del contenedor.
  - 768–1023 px: 2 columnas.
  - Desde 1024 px: 3 columnas; con seis servicios, dos filas de tres.
  - Separación amplia entre tarjetas (`--space-5`/`--space-6`).
- Tarjeta: foto 4:5 con esquinas redondeadas (`--radius-md`); debajo, nombre del servicio en mayúsculas con filete amarillo y descripción en gris claro. Sin borde, fondo ni sombra.
- Hover con ratón (`@media (hover: hover)`): la foto se amplía ≈5 % dentro de su caja sin desbordarla. Con `prefers-reduced-motion` no se anima. No hay foco, cursor de mano ni acción al pulsar.
- Sin foto, o si falla: placeholder 4:5 «Imagen no disponible».
- Apartado «¿Qué tocamos?» / «Què toquem?» (`h3`) bajo las tarjetas, con separación de `--space-8`:
  - Píldoras en fila flexible con salto de línea; borde verde corporativo y, alternando, amarillo; texto blanco.
  - Se adaptan al ancho disponible, de 320 a 1920 px, sin scroll horizontal.
  - No tienen hover, foco ni apariencia de botón.
- Lista vacía de servicios o de estilos: no se pinta esa parte; el título principal se mantiene.

## Navegación

- La cabecera enlaza `#servicios` (`id` en `app.html`), detecta la sección activa y su `scroll-padding-top` evita que la cabecera fija tape el `h2`.
- Sin Router y sin `id` duplicados (`servicios-titulo`, `estilos-titulo`).
- Jerarquía: `h2` de sección → `h3` de cada tarjeta y `h3` de estilos.
- Orden en móvil: título, tarjetas en el orden de los datos y estilos al final.

## Decisiones

- **Rejilla 1/2/3 con saltos en `md` y `lg`**: pedido en el prompt; `md` es la tablet.
- **Filete amarillo y píldoras verdes/amarillas**: aportan los detalles de color pedidos sin salpicaduras ni animaciones fuertes.
- **Zoom ≈5 %**: suave y contenido; sin movimiento con `prefers-reduced-motion`.

## Dudas pendientes

- Si las fotos definitivas necesitan otro recorte o un degradado bajo el nombre para el contraste.

## Discrepancias

- Ninguna con los planes anteriores.

## Descartado

- Texto sobre la foto: se pierde contraste con fotos de calle.
- Etiquetas con apariencia de botón: pedido explícito de no simular interacción.

## Fuera de alcance

- Lo indicado en la [especificación](../especificacion.md).
