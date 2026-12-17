---
type: plan
description: Composición, estados y comportamiento responsive del hero de Inicio.
sources:
  - resource: ../diseno.md
---

# Diseño web: sección Inicio (Hero)

Qué ve y qué puede hacer la persona en el hero.

## Intención

Una apertura clara: nombre, acción principal y vídeo, con decoración que acompañe sin estorbar.

## Contexto

Referencia visual: `public/images/logos/logo.png`. Cabecera fija de 4 rem (5 rem desde `lg`).

## Pantallas

Fondo verde a todo el ancho, de arriba abajo:

1. **Título** «XARANGA EL BECUADRO», negro, Anton, centrado.
2. **Botón** amarillo con borde negro, «Pide presupuesto» / «Demana pressupost» y flecha.
3. **Vídeo** 16:9 centrado: placeholder gris sin id; con id, miniatura y botón Play, y el reproductor sustituye la miniatura al pulsar.

Salpicaduras negras en la esquina superior izquierda y la inferior derecha.

| Ancho | Comportamiento |
|---|---|
| 320–425 px | Título en dos líneas sin desbordar; botón a buen tamaño táctil (≥ 44 px); vídeo a ancho del contenedor; salpicaduras pequeñas |
| 768 px | Título mayor, aún en dos líneas si no cabe; vídeo centrado |
| ≥ 1024 px | Título en una línea; salpicaduras grandes |
| 1440–1920 px | Contenido limitado por `--container-max-width`; fondo y salpicaduras a todo el ancho |

## Navegación

El botón salta con ancla HTML a `#contacto`. La cabecera marca `#inicio` como sección activa. Con Tab: enlaces de la cabecera, botón (foco negro visible) y reproductor.

## Decisiones

- **Título en dos `span` bloque en móvil**: garantiza el corte XARANGA / EL BECUADRO.

## Dudas pendientes

- Ninguna propia.

## Descartado

- Subtítulo o texto adicional bajo el título.

## Fuera de alcance

- Cualquier otra sección.
