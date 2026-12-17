---
type: plan
description: Tareas para implementar Servicios (imágenes, modelo y datos, i18n, l-grid--2-3, tarjeta, sección, tests unitarios y e2e, falsación y wiki) sin tocar Nosotros, Galería ni la cabecera.
sources:
  - resource: diseno/diseno-web.md
---

# Tareas: sección Servicios

Implementa el [diseño](diseno.md) en `src/app/features/servicio/`, `_l-grid.scss`, los dos JSON de i18n, seis imágenes y un test e2e.

## Intención

Dejar Servicios definitiva, editable solo con datos y traducciones, con fotos provisionales sustituibles después y con pruebas que comprueben de verdad datos, layout y accesibilidad.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md), [diseño web](diseno/diseno-web.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md), [datos](/agents_wiki/front/datos.md), [servicios](/agents_wiki/dominio/servicios.md).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*`, sin commit, push ni merge si no se piden. La wiki se actualiza al final.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npm run test:e2e`; formato con `npx prettier --check` solo en los ficheros tocados.
- No tocar los demás ficheros sin seguimiento del usuario (`galeria/act1.svg`, `inicio/`, `logos/`, `nosotros/`, `test-results/`). De `public/images/servicios/` solo se renombran las seis imágenes indicadas.
- No existen skills `/do-test*`: los tests usan Vitest y Playwright como en Nosotros (`src/app/features/nosotros/nosotros.spec.ts`, `e2e/nosotros.spec.ts`).
- Consultar Context7 para la documentación de Angular y ngx-translate antes de escribir código.
- Modelos por rol (AGENTS.md): implementar con sonnet; búsqueda con haiku. Máximo 2 intentos por fallo, con diagnóstico previo.

## Tareas

- [✅] **1. Renombrar las imágenes provisionales**
  - Archivos: `public/images/servicios/`.
  - Cambio: con `mv` (están sin seguimiento): `fallas.svg`→`fallas.jpg`, `fiestaspatronales.svg`→`fiestas-patronales.jpg`, `m&c.svg`→`moros-cristianos.jpg`, `semanasanta.svg`→`semana-santa.jpg`, `despedidas.svg`→`despedidas.jpg`, `eventosprivados.svg`→`eventos-privados.jpg`. No se cambia su contenido.
  - Verificación: `file` confirma JPEG en las seis; `ls` no muestra ningún `.svg` en `servicios/`; el `.gitkeep` sigue.

- [✅] **2. Modelo y datos**
  - Archivos: `src/app/features/servicio/servicio.model.ts`, `servicio.data.ts`.
  - Cambio: `Servicio` con `claveNombre`, `claveDescripcion`, `claveAlt` e `imagen?`; `EstiloMusical`; `SERVICIOS` y `ESTILOS_MUSICALES` con `as const satisfies` según el [diseño](diseno.md), con el comentario de contenido pendiente.
  - Verificación: `npm run build` compila.

- [✅] **3. Claves i18n**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: sustituir el bloque `servicios` por las claves de la tabla del [diseño](diseno.md) en los dos idiomas; retirar `items.servicio1..3`.
  - Verificación: `npm test -- --watch=false` (paridad de claves) pasa y Grep no encuentra `servicio1` ni `claveTitulo` en `src/`.

- [✅] **4. Modificador de rejilla**
  - Archivos: `src/styles/s05_layouts/_l-grid.scss`.
  - Cambio: añadir `&--2-3` (1 columna; `md`: 2; `lg`: 3) sin tocar `--2` ni `--3`.
  - Verificación: `npx prettier --check` y Grep de que `l-grid--2` y `l-grid--3` siguen intactos.

- [✅] **5. Componente `tarjeta-servicio`**
  - Archivos: `componentes/tarjeta-servicio/tarjeta-servicio.ts`, `.html`, `.scss`.
  - Cambio: `app-imagen` 4:5, nombre, descripción y estilos (sin borde ni fondo, filete amarillo, zoom en `@media (hover: hover)`, `prefers-reduced-motion`) según el [diseño](diseno.md); import de `Imagen` por alias `@shared/*`.
  - Verificación: `npm run build` compila; sin foto no hay `<img>`; Grep sin colores ni espaciados literales.

- [✅] **6. Componente `servicio`**
  - Archivos: `servicio.ts`, `servicio.html`, `servicio.scss`.
  - Cambio: `estilos = ESTILOS_MUSICALES`; plantilla con `l-grid--2-3`, `@if` para colecciones vacías, `h3` y lista de estilos; píldoras sin interacción.
  - Verificación: `npm run build` compila; `#servicios` y `servicios-titulo` aparecen una sola vez en el DOM.

- [✅] **7. Tests unitarios**
  - Archivos: `servicio.spec.ts`, `componentes/tarjeta-servicio/tarjeta-servicio.spec.ts`.
  - Casos: creación; un único `h2` con el título en es y ca; una tarjeta por servicio con el nombre y la descripción traducidos de su dato, en orden; `track` por id (el orden de datos se refleja); con `imagen` un `img` con `loading="lazy"`, `src` correcto y `alt` traducido; sin `imagen` placeholder visible y ningún `img`; con una imagen rota (`error`) placeholder; ninguna tarjeta es enfocable ni tiene `button`/`a`; colección de servicios vacía sin `ul` de tarjetas y con el `h2` presente; estilos pintados en orden con su texto traducido, sin `button`; `h3` de estilos y `aria-labelledby`; cambio de idioma sin recargar; todas las claves de los datos existen en es y ca.
  - Verificación: `npm test -- --watch=false` pasa.

- [✅] **8. Test e2e**
  - Archivos: `e2e/servicios.spec.ts`.
  - Casos (anchos 320, 375, 425, 768, 1024, 1440, 1920): sin scroll horizontal; columnas 1/2/3 según el ancho, comparando las posiciones `x` de las tarjetas; con seis servicios dos filas de tres desde 1024 px; tarjetas de la misma anchura; foto 4:5 (relación alto/ancho ≈1,25); sin peticiones 404; zoom en hover contenido dentro de la caja; estilos sin desbordar; `/#servicios` deja el `h2` visible bajo la cabecera; el enlace «Servicios» del menú lleva a la sección; cambio de idioma sin recargar.
  - Verificación: `npm run test:e2e` pasa en Chromium, Firefox y WebKit (o se indica cuál no se ha podido ejecutar).

- [✅] **9. Falsación de los tests**
  - Archivos: ninguno (solo lectura).
  - Cambio: lanzar un subagente `model: sonnet` con el perfil Falsador de `/.claude/skills/k-skill/subagentes.md` aplicado a `servicio.spec.ts`, `tarjeta-servicio.spec.ts` y `e2e/servicios.spec.ts`: debe intentar romperlos con mutaciones (cambiar un nombre o una clave, quitar el `track`, hacer clicable la tarjeta, poner `l-section--alt`, cambiar columnas, quitar `overflow: hidden`, ignorar `prefers-reduced-motion`, quitar una clave de `ca.json`) y decir cuáles no detectan el fallo. No modifica `falsador.md` ni escribe código. Si hay hallazgos, se corrigen los tests (máximo 2 vueltas).
  - Verificación: el falsador no deja hallazgos críticos ni importantes sin resolver.

- [✅] **10. Verificación final**
  - Archivos: ninguno.
  - Verificación: `npm test -- --watch=false`, `npm run build`, `npx prettier --check` en lo tocado y `git status` sin ficheros ajenos modificados.

## Decisiones

- **El falsador revisa los tests con el perfil de `k-skill`, sin tocar `falsador.md`**: no existen skills `/do-test*`.
- **Wiki al final, no antes**: el prompt pide no actualizarla hasta implementar.

## Documentación

- `/agents_wiki/dominio/servicios.md`: sustituir la lista de tipos de evento por los seis servicios elegidos, indicar los estilos musicales propuestos pendientes de confirmar y quitar la frase de las tres tarjetas provisionales; anotar que Bodas queda fuera de la sección.
- `/agents_wiki/front/estilos.md`: añadir `l-grid--2-3` y los bloques `servicio` y `tarjeta-servicio`.
- `/agents_wiki/front/diseno.md`: catálogo de layouts con `l-grid--2-3`.
- `/agents_wiki/front/i18n.md`: claves `servicios.*`.
- `/agents_wiki/front/datos.md`: mencionar `servicio.data.ts` (servicios y estilos) y que `imagen` opcional equivale al placeholder; imágenes provisionales `.jpg`.
- `/agents_wiki/front/arquitectura.md` y `/agents_wiki/front/glosario.md`: solo si cambian.
- `/agents_wiki/front/ADR.md`: dos entradas nuevas con el número siguiente.
- `/agents_wiki/index.md`: actualizar las descripciones de las páginas cambiadas.

### ADR propuestos

```markdown
## ADR-NN · Las rejillas con saltos intermedios son modificadores de l-grid
**Contexto:** Servicios necesita 1 columna en móvil, 2 en tablet y 3 en escritorio; `l-grid--3` salta a tres columnas desde `md`.
**Decisión:** Se añade `l-grid--2-3` en `l-grid` en lugar de CSS propio en la feature, sin tocar `--2` ni `--3`.
**Alternativas descartadas:** `grid-template-columns` en `servicio.scss`, porque duplica los breakpoints; cambiar `l-grid--3`, porque afectaría a otros usos.
**Consecuencias:** Los breakpoints siguen en un solo sitio; una nueva variante de columnas se añade como modificador. Se comprueba con el e2e de columnas.

## ADR-NN · Las etiquetas de estilo musical y las tarjetas de servicio no son interactivas
**Contexto:** Las tarjetas y los estilos no tienen acción asociada y la contratación se decide en el plan de Contacto.
**Decisión:** Las tarjetas son `article` sin enlace ni botón y los estilos son un `ul` de píldoras sin hover ni rol de botón.
**Alternativas descartadas:** Tarjetas clicables que preseleccionen el servicio en el formulario, porque está fuera de alcance; píldoras con apariencia de botón, porque inducen a pulsar.
**Consecuencias:** Ni las tarjetas ni los estilos aparecen en el orden de tabulación. Un test unitario lo comprueba.
```

## Dudas pendientes

- Estilos musicales reales.
- Texto de Semana Santa y textos alt provisionales.
- Si Bodas se incorporará más adelante y cómo afecta al tipo de evento del formulario (plan de Contacto).
- Qué hacer con los `.jpg` provisionales cuando lleguen los `.webp`.

## Discrepancias

- Ver la [especificación](especificacion.md): Bodas, Fiestas populares frente a patronales y `.webp` frente a `.jpg` provisionales. La wiki (`dominio/servicios.md`) queda desactualizada hasta la tarea de documentación.

## Descartado

- Actualizar la wiki antes de implementar.
- Incluir Bodas sin imagen ni decisión del usuario.

## Fuera de alcance

- Precios, tarifas y calculadora de presupuestos.
- Formulario de contratación y preselección de servicios.
- Repertorio completo y nombres de canciones.
- Galería, patrocinadores, backend y Angular Router.
- Descargar o generar fotografías.
- Commits, pushes y merges.
