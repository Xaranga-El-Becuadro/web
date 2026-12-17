---
type: plan
description: Fase 1 del sistema de diseño: fuentes autoalojadas, utilidades SCSS sin mixins, tokens nuevos con compatibilidad temporal y tipografía base.
sources:
  - resource: diseno.md
---

# Tareas 001: base del sistema de diseño

Deja listas las fuentes, las utilidades sin mixins, los tokens y la tipografía, sin romper el aspecto actual.

## Intención

Se construye de abajo arriba para que cada tarea compile. Los tokens nuevos se añaden junto a los antiguos (bloque de compatibilidad) para que los componentes sigan viéndose bien hasta migrarlos en la fase 002; el bloque se elimina en la fase 003.

## Contexto

- Diseño: [diseno.md](diseno.md), con [analisis.md](analisis.md) y [especificacion.md](especificacion.md).
- Se aplica con `/do-plan-aplicar` después de `rellenar-agentes` (wiki ya en `front/`, `AGENTS.md` completo y `k-wiki` creada), en una rama `ft/*`, sin commit.
- La tarea 1 necesita red: descarga las fuentes y sus licencias una sola vez.

## Tareas

- [✅] **1. Descargar fuentes y licencias**
  - Archivos: `public/fonts/anton-latin-400.woff2`, `inter-latin-400.woff2`, `inter-latin-700.woff2`, `anton-OFL.txt`, `inter-OFL.txt` (y borrar `public/fonts/.gitkeep`).
  - Cómo: pedir `https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700&display=swap` con un User-Agent de navegador moderno y bajar los `.woff2` del bloque `/* latin */` de cada peso; las licencias, de `https://raw.githubusercontent.com/google/fonts/main/ofl/anton/OFL.txt` y `.../ofl/inter/OFL.txt`.
  - Verificación: los cinco ficheros existen y no están vacíos; los `.woff2` empiezan por `wOF2` (`head -c4`); si una descarga falla, la tarea queda en ❌.

- [✅] **2. Declarar las fuentes**
  - Archivos: `src/styles/s03_base/_fonts.scss` (nuevo) y `src/styles/s03_base/_index.scss` (`@forward 'fonts'`).
  - Detalle: tres `@font-face` (`Anton` 400, `Inter` 400 y 700) con `font-display: swap` y `src: url('/fonts/<archivo>.woff2') format('woff2')`.
  - Verificación: `npm run build` pasa y `dist/web/browser/fonts/` contiene los tres `.woff2`.

- [✅] **3. Eliminar los mixins**
  - Archivos: `src/styles/s01_utilities/_mixins.scss` (borrar), `_index.scss`, `src/styles/s03_base/_base.scss`, `src/styles/s05_layouts/_l-grid.scss`, `src/styles/s06_global/_g-visibility.scss`, `src/app/shared/common/cabecera/cabecera.scss`.
  - Detalle: cada `@include` pasa a `@media (min-width: u.breakpoint('<nombre>'))` o a `@media (prefers-reduced-motion: no-preference | reduce)`; si un `@use ... as u` queda sin usar, se quita. Si `u.breakpoint()` no compila sin interpolación, se usa `#{u.breakpoint('<nombre>')}`.
  - Verificación: `grep -rn "@include\|_mixins\|motion-safe\|motion-reduce" src` no devuelve nada y `npm run build` pasa.

- [✅] **4. Tokens nuevos con compatibilidad temporal**
  - Archivos: `src/styles/s03_base/_tokens.scss`.
  - Detalle: según el apartado «`s03_base/_tokens.scss`» de [diseno.md](diseno.md): `color-scheme: dark`, paleta del usuario más `--color-border-strong`, `--color-focus` y `--color-text-on-placeholder`, tipografía, espaciado `--space-1` a `--space-9`, formas, movimiento y layout. Los tokens antiguos que siguen en uso se mantienen en un bloque final `/* Compatibilidad: se elimina en tareas-003 */`; donde un nombre coincide con otro nuevo (`--space-1` a `--space-6`), la compatibilidad no los redefine.
  - Verificación: `npm run build` pasa; `grep -c "Compatibilidad" src/styles/s03_base/_tokens.scss` da 1.

- [✅] **5. Tipografía y estilos base**
  - Archivos: `src/styles/s03_base/_typography.scss`, `src/styles/s03_base/_base.scss`.
  - Detalle: según [diseno.md](diseno.md): `body` con tipografía, colores y `font-synthesis: none`; `h1`–`h6` y `small` con la escala; `:focus-visible` con `--color-focus`.
  - Verificación: `npm run build` y `npm test -- --watch=false` pasan.

## Decisiones

- **Compatibilidad temporal de tokens**: evita que la web se vea mal entre fases; se elimina en la fase 003.
- **Descarga de fuentes dentro del plan**: es un paso puntual y comprobable, con parada en ❌ si falla.
- _Candidata a ADR → /agents_wiki/front/ADR.md_: ADR-09 y ADR-10 (texto abajo).

## Documentación

- `/agents_wiki/front/estilos.md`: quitar los mixins de la capa `s01_utilities` y añadir `_fonts.scss` en `s03_base`.
- `/agents_wiki/front/ADR.md`: añadir ADR-09 y ADR-10.

### ADR propuestos

```markdown
## ADR-09 · Los estilos no usan mixins de Sass
- **Contexto:** el sistema de estilos tenía tres mixins (`mq`, `motion-safe`, `motion-reduce`) para las media queries.
- **Decisión:** no se usan mixins; las media queries se escriben con `@media` directo, con `u.breakpoint()` para los anchos y `prefers-reduced-motion` para el movimiento.
- **Alternativas descartadas:** mantener los tres mixins existentes: el responsable del proyecto prefiere CSS y funciones simples, sin abstracciones de Sass.
- **Consecuencias:** `s01_utilities` solo contiene variables, breakpoints y funciones; cada media query se escribe completa.

## ADR-10 · Las fuentes se alojan en el propio sitio
- **Contexto:** la web usa Anton para titulares e Inter para texto, y se despliega como sitio estático.
- **Decisión:** `.woff2` del subconjunto `latin` en `public/fonts/`, con `font-display: swap`, su licencia OFL y `font-synthesis: none`.
- **Alternativas descartadas:** CDN de Google Fonts, que añade una dependencia externa y envía datos del visitante; paquete `@fontsource`, que añade dependencias npm.
- **Consecuencias:** añadir un peso o un alfabeto exige añadir su archivo y su `@font-face`.
```

## Dudas pendientes

- Que `@media (min-width: u.breakpoint('md'))` compile sin interpolación: la tarea 3 lo comprueba.

## Discrepancias

- [diseno.md](diseno.md) elimina los tokens antiguos directamente; aquí se mantienen en un bloque temporal hasta la fase 003. Afecta a [diseno.md](diseno.md).
- Las rutas de la wiki usan `front/` porque `rellenar-agentes` se aplica antes; [analisis.md](analisis.md) y [diseno.md](diseno.md) las citan con `web/`.

## Descartado

- Eliminar los tokens antiguos de una vez: deja la web mal vista entre fases.

## Fuera de alcance

- Componentes, layouts, estilos de componentes Angular y la página `diseno.md` (fase 002).
- Rediseñar las secciones, `c-card`, `c-link`, `c-field`, `c-badge`, `@keyframes`, logotipo, formulario y menú móvil.
