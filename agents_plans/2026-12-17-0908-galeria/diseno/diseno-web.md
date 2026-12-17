---
type: plan
description: Pantalla de Galería: título, filtros, rejilla de una columna en móvil y dos desde lg con el último impar centrado, «Ver más» y bloque de Instagram, con fondo negro y animación discreta.
sources:
  - resource: ../diseno.md
---

# Diseño web: sección Galería

Maquetar la galería a partir de los tokens y layouts del sistema de diseño, sin salpicaduras y coherente con Nosotros y Servicios.

## Intención

Que las fotos y los vídeos se vean grandes y con aire, que cambiar de filtro o pedir más no desplace ni rompa la página, y que el final de la sección lleve al Instagram sin competir con el contenido.

## Contexto

- [Diseño](../diseno.md) y [estilos](/agents_wiki/front/estilos.md).
- Breakpoints de `s01_utilities` (`sm` 36rem, `md` 48rem, `lg` 64rem, `xl` 80rem). Nosotros ya pasa a dos columnas en `lg`.
- Foco global: `:focus-visible { outline: 3px solid var(--color-focus) }`. El movimiento reducido ya se aplica globalmente.

## Pantallas

**Galería** (`section.galeria.l-section`, sin `--alt`, fondo `--color-bg-primary` negro; `aria-labelledby="galeria-titulo"`; host `app-galeria#galeria`)

1. `h2#galeria-titulo.c-title`: «En directo» / «En directe», blanco.
2. Filtros (`.galeria__filtros`): grupo de tres botones. El activo (`aria-pressed="true"`) lleva fondo amarillo con texto de contraste; los demás, borde y texto claro. Foco visible. Tamaño táctil mínimo de 44 px. Se ajustan en fila y pueden envolver en 320 px.
3. Estado vacío (`.galeria__vacio`): párrafo con el mensaje cuando `visibles()` está vacío.
4. Rejilla (`ul.galeria__lista`): una columna en móvil; desde `lg` dos columnas de igual anchura (`repeat(2, minmax(0, 1fr))`) con `gap` de `--space-5`/`--space-6`. Cada `li.galeria__item` contiene `app-imagen` o `app-youtube-player` a todo el ancho, con su proporción reservada. Las fotos usan `object-fit: cover`. Los elementos se alinean al inicio.
5. Último impar (`lg`): `.galeria__item:last-child:nth-child(odd)` ocupa `grid-column: 1 / -1`, con `justify-self: center` y ancho máximo igual a una columna (`calc((100% - gap) / 2)`). En móvil no cambia nada.
6. Aparición: cada `.galeria__item` entra con un fundido breve (opacidad, 200–300 ms, sin desplazamiento). Con `prefers-reduced-motion: reduce` no hay animación.
7. «Ver más» (`.galeria__mas`): botón centrado bajo la rejilla, visible solo si `hayMas()`. Debajo, o junto a él, `p.galeria__anuncio` con `aria-live="polite"` («Mostrando X de Y»), visible pero discreto.
8. Instagram (`.galeria__instagram`, `@if` con URL): bloque centrado con una línea de acento (verde) encima, `h3` «¿Quieres ver más?» / «Vols vore'n més?», párrafo y botón con icono SVG de Instagram y texto «Síguenos en Instagram» / «Seguix-nos en Instagram». Botón con colores corporativos (amarillo con texto oscuro, borde verde al foco/hover). `target="_blank"` y `rel="noopener noreferrer"`.
9. `app-visor-imagen` al final de la sección, recibe las fotos reales de la colección visible.

## Navegación

- `#galeria` ya existe en el host y en el menú de la cabecera; `scroll-padding-top` global deja el título visible bajo la cabecera.
- Orden de secciones: Inicio, Nosotros, Servicios, **Galería**, Contacto (sin cambios).
- Teclado: Tab recorre filtros, fotos ampliables, reproductores y «Ver más», y el enlace de Instagram al final. En el visor: flechas, Escape y deslizamiento táctil.
- Anchos a verificar: 320, 375, 425, 768, 1024, 1440 y 1920 px, sin scroll horizontal.

## Decisiones

- **Dos columnas desde `lg` (1024 px)**: coherente con Nosotros; a 768 px dos vídeos 16:9 serían demasiado pequeños.
- **Fondo negro (`l-section` sin `--alt`)**: lo pide el usuario.
- **Fundido breve de entrada**: es la animación discreta pedida, sin movimiento y desactivada con `prefers-reduced-motion`.
- **Último impar centrado con ancho de una columna**: sin hueco y sin ampliar de más.
- **Botón activo en amarillo y bloque de Instagram con acento verde**: usa los detalles amarillos y verdes corporativos.
- **El h3 del bloque de Instagram**: mantiene la jerarquía h2 → h3 bajo «En directo».

## Dudas pendientes

- Nada.

## Descartado

- Salpicaduras decorativas: lo excluye el usuario.
- Tamaños mixtos o rejilla tipo mosaico: la spec pide columnas uniformes.
- Carrusel o scroll horizontal: contradice «sin desplazamiento horizontal».

## Fuera de alcance

- Cambios en Nosotros, Servicios, Contacto, cabecera y Hero.
- Un sistema de iconos común.
