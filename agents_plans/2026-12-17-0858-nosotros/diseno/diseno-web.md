---
type: plan
description: Pantalla de Nosotros en móvil (una columna) y escritorio (dos columnas 55/45 desde lg), con la foto en placeholder 3:2 y sin cambios de navegación.
sources:
  - resource: ../diseno.md
---

# Diseño web: sección Nosotros

Cómo se ve y se recorre la sección Nosotros en cada ancho.

## Intención

Que la presentación se lea cómoda en móvil y tenga protagonismo fotográfico en escritorio, con la identidad visual del resto de la web.

## Contexto

- Cadena: [diseño](../diseno.md). Tokens y clases: [diseño de la web](/agents_wiki/front/diseno.md).
- Anchos de comprobación: 320, 375, 425, 768, 1024, 1440 y 1920 px.

## Pantallas

### Móvil y tablet (bajo 1024 px)

1. `h2` «¿Quiénes somos?» (`c-title`), alineado a la izquierda como en las demás secciones.
2. Foto o placeholder 3:2 a todo el ancho del contenedor.
3. Tres párrafos separados por `--space-4`, con el nombre, Silla (Valencia) y «la música y la fiesta» en verde y negrita.
4. Frase destacada en amarillo, negrita y `--font-size-h4`.

### Escritorio (desde 1024 px)

- Título arriba. Debajo, dos columnas 11fr/9fr (≈55/45) con `--space-8` entre ellas y centradas en vertical: foto a la izquierda; párrafos y frase a la derecha, con línea máxima de 60 caracteres.
- Ancho limitado por `l-container`; a 1440 y 1920 px la sección no crece más.

### Estados

- **Sin foto**: placeholder gris con icono y «Imagen no disponible», proporción 3:2; no es interactivo.
- **Con foto**: imagen con `object-fit: cover` y un botón transparente encima para ampliar; el visor abre una sola imagen, con cierre por botón, `Esc` y foco devuelto.
- Sin animaciones; el fundido de `imagen` se anula con `prefers-reduced-motion`.

## Navegación

- Se mantiene `#nosotros`, el enlace «Nosotros» de la cabecera y la detección de sección activa. La cabecera fija no tapa el título gracias a `scroll-padding-top`.
- Solo hay elementos enfocables con foto cargada (el botón de ampliar y los del visor).

## Decisiones

- **Foto antes que texto en móvil**: es el orden pedido y da contexto visual antes de leer.
- **Alineación a la izquierda del título**: coincide con Servicios y Galería.

## Dudas pendientes

- Ninguna propia de este anexo.

## Descartado

- Frase destacada a ancho completo bajo las dos columnas en escritorio: el usuario la quiere en la columna del texto.

## Fuera de alcance

- Lo de la [especificación](../especificacion.md).
