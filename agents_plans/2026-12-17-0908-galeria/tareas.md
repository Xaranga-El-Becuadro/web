---
type: plan
description: Tareas para implementar la galería: modelo y datos, URL de Instagram, swipe del visor, lógica, plantilla y estilos, Instagram, i18n, tests unitarios y e2e, falsador y verificación final.
sources:
  - resource: diseno/diseno-web.md
---

# Tareas: sección Galería

Implementar la galería según el [diseño](diseno.md) y su [anexo web](diseno/diseno-web.md). Rama de trabajo: `ft/videos` o la que se indique, nunca `main`; sin merge ni push salvo petición.

## Intención

Dejar la sección terminada ahora, con datos provisionales, para activarla con las fotos reales después. Si algo no sale como se prevé, mandan la [especificación](especificacion.md) y sus «Descartado» y «Fuera de alcance».

## Contexto

- Cadena: [especificación](especificacion.md) → [análisis](analisis.md) → [diseño](diseno.md) → [diseño web](diseno/diseno-web.md).
- Antes de tocar SCSS, i18n o crear imports, leer las páginas de la wiki que indica `AGENTS.md` (`estilos.md`, `i18n.md`, `arquitectura.md`).
- Vitest: `npm test -- --watch=false`. E2E con Playwright como `e2e/nosotros.spec.ts`. Formato: `npm run format`.
- Roles de modelos según `AGENTS.md`: implementación y falsador con sonnet (medium). Máximo 2 intentos por fallo, con diagnóstico previo.

## Tareas

- [✅] **1. Modelo y datos de la galería**
  - Archivos: `src/app/features/galeria/galeria.model.ts`, `src/app/features/galeria/galeria.data.ts`
  - Verificación: compila con tipado estricto; `ELEMENTOS_GALERIA` usa `as const satisfies readonly ElementoGaleria[]`; 6 imágenes sin `ruta` más el vídeo `k0BMZufJfhw`; el orden se cambia solo en el array.

- [✅] **2. URL de Instagram en el config**
  - Archivos: `src/app/core/config/redes-sociales.config.ts`
  - Verificación: solo Instagram con `https://www.instagram.com/xarangaelbecuadro/`; las otras tres redes siguen en `''`.

- [✅] **3. Swipe en el visor compartido**
  - Archivos: `src/app/shared/ui/dialogos/visor-imagen/visor-imagen.ts`, `.html`, `.scss`, `visor-imagen.spec.ts`
  - Verificación: deslizar ≥ 50 px horizontal cambia de foto de forma circular; un deslizamiento vertical o corto no hace nada; con una sola imagen no actúa; no cierra el visor; API sin cambios; tests del visor en verde.

- [✅] **4. Lógica de `galeria.ts`**
  - Archivos: `src/app/features/galeria/galeria.ts`
  - Verificación: signals `filtro` y `cantidad`; `filtrados`, `visibles`, `hayMas`, `anuncio` e `imagenesVisor` con `computed()`; cambiar filtro reinicia a 4; `ampliar` calcula el índice por `id` y abre el visor; la colección original no se muta.

- [✅] **5. Plantilla y estilos**
  - Archivos: `src/app/features/galeria/galeria.html`, `src/app/features/galeria/galeria.scss`
  - Verificación: fondo negro sin `--alt`; filtros con `aria-pressed`; rejilla de 1 columna y 2 desde `lg`; último impar centrado; «Ver más» y región `aria-live`; foco al primer elemento nuevo si el botón desaparece; fundido desactivado con `prefers-reduced-motion`; BEM y tokens, sin colores sueltos.

- [✅] **6. Bloque de Instagram**
  - Archivos: `src/app/features/galeria/galeria.ts`, `galeria.html`, `galeria.scss`
  - Verificación: se pinta solo con URL; enlace con `target="_blank"` y `rel="noopener noreferrer"`; la URL sale del config; el icono SVG tiene `aria-hidden`.

- [✅] **7. Traducciones**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`
  - Verificación: claves `galeria.*` idénticas en ambos; se retira `galeria.imagenPendiente`; `nav.galeria` intacto; pasa `i18n-paridad.spec.ts`.

- [✅] **8. Tests unitarios de la galería**
  - Archivos: `src/app/features/galeria/galeria.spec.ts`
  - Verificación: creación; render inicial (4 elementos); colección vacía; menos de 4; más de 4; filtros Fotografías, Vídeos y vuelta a Todo; «Ver más» suma 4 y se oculta; reinicio al cambiar de filtro; integración con `app-imagen`, `app-youtube-player` y `app-visor-imagen`; placeholders y vídeos fuera del visor; índice correcto con contenido intercalado; textos en es y ca; enlace y ausencia del bloque de Instagram; atributos de accesibilidad. Datos de prueba aislados y sin conexión a YouTube.

- [✅] **9. Test e2e de la galería**
  - Archivos: `e2e/galeria.spec.ts`
  - Verificación: sin scroll horizontal a 320, 375, 425, 768, 1024, 1440 y 1920 px; dos columnas desde `lg` y una en móvil; sin hueco con impar; `/#galeria` deja el título bajo la cabecera; filtros y «Ver más»; el enlace del menú lleva a la sección.

- [✅] **10. Revisión con el falsador**
  - Archivos: `.claude/skills/do-skill/subagents/falsador.md` (solo se lee), `src/app/features/galeria/galeria.spec.ts`, `e2e/galeria.spec.ts`, `visor-imagen.spec.ts`
  - Verificación: subagente falsador con `model: sonnet` sobre los tests; `PASS` o se corrigen los `FAIL` (máximo 2 intentos).

- [✅] **11. Verificación final**
  - Archivos: ninguno nuevo.
  - Verificación: `npm test -- --watch=false`, e2e de galería, `npm run build` y `npm run format` sin errores; `git status` sin ficheros ignorados añadidos; la sección se ve bien a los siete anchos.

## Decisiones

- Las de [diseño](diseno.md) y [diseño web](diseno/diseno-web.md) siguen vigentes.
- **Un solo plan de tareas**: la funcionalidad es pequeña; no hace falta dividir en fases.

## Documentación

- `/agents_wiki/front/datos.md`: modelo discriminado y datos de galería, y URL de Instagram en el config de redes.
- `/agents_wiki/front/arquitectura.md`: galería usa visor, imagen, youtube-player y el config de redes; sin dependencias entre features.
- `/agents_wiki/front/estilos.md`: SCSS de galería (filtros, rejilla, último impar, bloque de Instagram) y swipe del visor.
- `/agents_wiki/front/diseno.md`: el visor admite swipe; galería con fondo negro y dos columnas desde `lg`.
- `/agents_wiki/front/i18n.md`: claves `galeria.*`.
- `/agents_wiki/front/glosario.md`: términos nuevos si aplican (filtro de galería, paso de «Ver más»).
- `/agents_wiki/front/ADR.md`: ADR propuestos abajo.
- `/agents_wiki/index.md`: actualizar las descripciones de las páginas cambiadas.

### ADR propuestos

```markdown
## ADR-NN · La galería usa una unión discriminada y una ruta opcional para activar las fotos
**Contexto:** las fotos definitivas no existen todavía y la sección debe estar terminada sin hacer peticiones a ficheros inexistentes.
**Decisión:** `ElementoGaleria` es `ImagenGaleria | VideoGaleria` discriminada por `tipo`; una imagen sin `ruta` se pinta como placeholder no ampliable. El visor solo recibe imágenes con `ruta` de la colección visible y el índice de apertura se calcula por `id`.
**Alternativas descartadas:** un campo `origen` nulo en un único tipo, porque no distingue imágenes de vídeos con tipos; calcular el índice sobre toda la colección, porque falla con vídeos y placeholders intercalados.
**Consecuencias:** activar una foto es añadir su `ruta` en `galeria.data.ts`; los tests cubren el contenido mixto.
```

```markdown
## ADR-NN · El swipe del visor de imágenes usa pointer events propios
**Contexto:** la galería pide gestos de deslizamiento en móvil y el visor compartido no los tenía.
**Decisión:** `visor-imagen` detecta deslizamientos horizontales con pointer events (umbral de 50 px y dominio horizontal) y los traduce a anterior/siguiente circular, sin cambiar su API.
**Alternativas descartadas:** añadir una librería de gestos, por no sumar dependencias; limitarse a botones y teclado, por no cumplir lo pedido.
**Consecuencias:** el comportamiento se prueba en `visor-imagen.spec.ts`; el contenedor usa `touch-action: pan-y`.
```

## Dudas pendientes

- Nada. El perfil de Instagram correcto es `xarangaelbecuadro` (sin doble «a»), confirmado por el usuario.

## Discrepancias

- Nada.

## Descartado

- Dividir en fases `tareas-001.md`…: funcionalidad pequeña.

## Fuera de alcance

- Lo excluido en la [especificación](especificacion.md), actualizar la wiki antes de implementar, commits, push y merge.
