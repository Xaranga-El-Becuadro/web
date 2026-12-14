---
type: plan
description: Fase 2 del sistema de diseño: componentes CSS, layouts, utilidades globales y estilos de los componentes Angular con los tokens nuevos.
sources:
  - resource: tareas-001.md
---

# Tareas 002: componentes y layouts

Migra botones, campos, layouts, utilidades globales y componentes Angular a los tokens nuevos.

## Intención

Con los tokens ya definidos, cada componente deja de usar valores antiguos. Se hace por grupos para que cada tarea compile y se pueda revisar por separado.

## Contexto

- [tareas-001.md](tareas-001.md) y el diseño [diseno.md](diseno.md).
- Correspondencia del espaciado antiguo: `--space-3`→`--space-4`, `--space-4`→`--space-5`, `--space-5`→`--space-6`, `--space-6`→`--space-7` (`--space-1` y `--space-2` no cambian). Al migrar un fichero, se revisa cada `var(--space-N)` contra esta tabla.

## Tareas

- [✅] **1. Botones**
  - Archivos: `src/styles/s04_components/_c-button.scss`, `src/app/shared/common/boton-whatsapp/boton-whatsapp.scss`.
  - Detalle: según el apartado `s04_components` de [diseno.md](diseno.md): `--primary`, `--secondary`, `--lg`, y estados `hover`, `active`, `focus-visible` y `disabled`.
  - Verificación: `npm run build` pasa y `grep -n "color-green\|color-yellow\|color-white\|color-black" src/styles/s04_components/_c-button.scss` no devuelve nada.

- [✅] **2. Títulos y campos**
  - Archivos: `src/styles/s04_components/_c-title.scss`, `_c-input.scss`, `_c-select.scss`, `_c-textarea.scss`.
  - Detalle: `c-title` con Anton y mayúsculas; los tres campos con fondo `--color-bg-surface`, borde `--color-border-strong`, `:focus-visible` con `--color-focus` y `--shadow-glow`, `--invalid` con `--color-error`, `:disabled` y `::placeholder` en `--color-text-secondary`.
  - Verificación: `npm run build` pasa; los cuatro ficheros no usan tokens antiguos (`grep` de `--color-grey`, `--color-green`, `--color-yellow`, `--color-black`, `--color-white`, `--radius)` sin resultados).

- [✅] **3. Layouts y utilidades globales**
  - Archivos: `src/styles/s05_layouts/_l-container.scss`, `_l-grid.scss`, `_l-section.scss`, `src/styles/s06_global/_g-spacing.scss`, `_g-text.scss`, `_g-visibility.scss`.
  - Detalle: `l-section` con `--space-8` y `--space-9` desde `md`, `--alt` con `--color-bg-secondary`; `g-spacing` con bucle `@for $i from 1 through 9`; `g-text-accent`.
  - Verificación: `npm run build` pasa y `grep -rn "g-mt-3\|g-mb-3" src/app` no devuelve ningún uso roto (si hay usos de las clases antiguas, se actualizan al nuevo número según la tabla).

- [✅] **4. Estilos de los componentes Angular**
  - Archivos: `src/app/shared/common/cabecera/cabecera.scss`, `selector-idioma/selector-idioma.scss`, `pie-pagina/pie-pagina.scss`, `src/app/shared/ui/componentes/placeholder/placeholder.scss`, `reproductor-video/reproductor-video.scss`, `src/app/shared/ui/dialogos/visor-imagen/visor-imagen.scss`, `src/app/features/servicio/componentes/tarjeta-servicio/tarjeta-servicio.scss`, `patrocinador/patrocinador.scss`, `contacto/contacto.scss`, `inicio/inicio.scss`, `nosotros/nosotros.scss`, `galeria/galeria.scss`, `servicio/servicio.scss`.
  - Detalle: según [diseno.md](diseno.md), sección «Estilos de componentes Angular», y la tabla de espaciado de este fichero.
  - Verificación: `npm run build` y `npm test -- --watch=false` pasan; `grep -rn "color-green\|color-yellow\|color-grey\|color-bg)\|color-text)" src/app` no devuelve nada.

- [ ] **5. Revisión visual (manual)**
  - Archivos: ninguno.
  - Verificación: el usuario arranca `npm start`, abre `http://localhost:4200` y confirma que se leen el texto y los botones, que la cabecera, el pie y las secciones se distinguen, y que el foco por teclado se ve. Hasta que responda no se marca ✅ ni ❌.

## Decisiones

- **Revisión visual manual al final de la fase**: no se puede comprobar el aspecto desde la sesión.
- _Candidata a ADR → /agents_wiki/front/ADR.md_: ADR-11 y ADR-12 (texto abajo).

## Documentación

- `/agents_wiki/front/diseno.md` (nueva): paleta y resumen de contraste, tipografías y escala, escala de espaciado, formas, movimiento, breakpoints y tabla de clases BEM por componente.
- `/agents_wiki/index.md`: línea de `diseno.md` en la sección `## Front`, con su `description`.
- `/agents_wiki/front/estilos.md`: enlace a `diseno.md`.
- `/agents_wiki/front/ADR.md`: añadir ADR-11 y ADR-12.

### ADR propuestos

```markdown
## ADR-11 · El sitio tiene un único tema oscuro
- **Contexto:** la paleta corporativa define fondo negro y texto blanco por defecto.
- **Decisión:** un solo tema oscuro con `color-scheme: dark` y los verdes y amarillos como acentos.
- **Alternativas descartadas:** tema claro, o claro y oscuro con `prefers-color-scheme`: duplican el trabajo de estilos y de comprobación de contraste.
- **Consecuencias:** los fondos de acento llevan texto negro; no existe una variante clara de los tokens.

## ADR-12 · Bordes de controles y texto de placeholder se eligen por contraste
- **Contexto:** `--color-border` (`neutral-700`) da 1,66:1 sobre negro y el texto blanco sobre `--color-placeholder-bg` da 3,95:1, por debajo de AA.
- **Decisión:** los bordes de los controles usan `--color-border-strong` (5,32:1) y el texto de los placeholders usa `--color-text-on-placeholder` (negro, 5,32:1); `--color-border` solo se usa como separador decorativo.
- **Alternativas descartadas:** cambiar los colores de la paleta, que decide el usuario; texto blanco en los placeholders, que no pasa AA.
- **Consecuencias:** cada par nuevo de texto y fondo se comprueba contra la tabla de contraste de `diseno.md`.
```

## Dudas pendientes

- Ninguna, salvo lo que salga de la revisión visual.

## Discrepancias

- [diseno.md](diseno.md) no incluye una revisión visual manual; aquí se añade como tarea 5. Afecta a [diseno.md](diseno.md).

## Descartado

- Migrar todos los componentes en una sola tarea: más difícil de revisar y de localizar un fallo.

## Fuera de alcance

- Eliminar el bloque de compatibilidad de tokens y la comprobación final (fase 003).
- Rediseñar las secciones, `c-card`, `c-link`, `c-field`, `c-badge`, `@keyframes`, logotipo, formulario y menú móvil.
