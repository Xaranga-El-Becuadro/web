---
type: plan
description: Tareas para implementar el hero de Inicio (i18n, variante de botón, SVG, datos, componente, tests y verificación visual) y documentarlo.
sources:
  - resource: diseno/diseno-web.md
---

# Tareas: sección Inicio (Hero)

Implementa el [diseño](diseno.md) en `src/app/features/inicio/` y recursos asociados.

## Intención

Sustituir el esqueleto provisional por el hero final reutilizando `youtube-player` y `c-button`, sin tocar los componentes multimedia.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md), [diseño web](diseno/diseno-web.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md), [ADR](/agents_wiki/front/ADR.md) (último: ADR-20).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*`, sin commit, push ni merge si no se piden. La wiki se actualiza al final.
- Comandos: `npm test -- --watch=false`, `npm run build`; formato con `npx prettier --check` solo en los ficheros tocados.
- No añadir `public/images/logos/logo.png` ni la foto de `nosotros/` a este trabajo (están sin seguimiento y son ajenas).
- Consultar con Context7 la documentación de Angular antes de escribir código.

## Tareas

- [✅] **1. Claves i18n de inicio**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: añadir `inicio.presupuesto` y `inicio.videoTitulo`; mantener `inicio.titulo` igual en ambos; retirar `inicio.subtitulo` e `inicio.video` si Grep confirma que nadie los usa.
  - Verificación: `i18n-paridad.spec.ts` pasa.

- [✅] **2. Variante `c-button--on-accent`**
  - Archivos: `src/styles/s04_components/_c-button.scss`.
  - Cambio: fondo `--color-secondary`, texto y borde `--color-black`, hover `--color-secondary-dark`, foco negro de 3 px con offset 2 px. Solo tokens.
  - Verificación: sin valores sueltos; contraste del borde ≥ 3:1 sobre el verde.

- [✅] **3. Recursos gráficos provisionales (grises)**
  - Archivos: `public/images/decoracion/salpicadura-superior.svg`, `public/images/decoracion/salpicadura-inferior.svg`, `public/images/inicio/portada-video.webp`.
  - Cambio: el usuario no tiene las imágenes todavía y las aportará más adelante: se crean ficheros grises con el nombre y la proporción definitivos para que el código no cambie al sustituirlos. Salpicaduras: SVG de forma sencilla en gris (`--color-placeholder-bg`, `#7a7a7a` equivalente a neutral-500) con `viewBox`, < 15 KB, sin texto ni scripts. Portada: WebP gris 1280×720 (16:9). Sustituir luego cada fichero por el definitivo con el mismo nombre; si la salpicadura final es negra, sustituir el SVG sin tocar CSS.
  - Verificación: los tres ficheros existen, abren en el navegador y la portada es 16:9.

- [✅] **4. Datos del vídeo**
  - Archivos: `src/app/features/inicio/inicio.data.ts`.
  - Cambio: `VIDEO_INICIO = { videoId: null, miniatura: '/images/inicio/portada-video.webp' }`; sin inventar id.
  - Verificación: compila en modo estricto.

- [✅] **5. Componente Inicio**
  - Archivos: `src/app/features/inicio/inicio.ts`, `inicio.html`, `inicio.scss`.
  - Cambio: según el diseño (h1 con dos `span`, botón con ancla `#contacto`, `app-youtube-player`, salpicaduras decorativas, `overflow: clip`, sin altura fija).
  - Verificación: `npm run build` sin errores; un solo `h1`; sin `iframe` al cargar.

- [✅] **6. Tests**
  - Archivos: `src/app/features/inicio/inicio.spec.ts`, `src/app/app.spec.ts` si hace falta.
  - Cambio: creación; un `h1` con el nombre; `a[href="#contacto"]` con texto traducido en es y ca; `app-youtube-player` presente; sin id, `app-placeholder` y ningún `iframe`; salpicaduras con `alt=""` y `aria-hidden`; `#contacto` e `#inicio` existen y la cabecera enlaza `#inicio`.
  - Verificación: `npm test -- --watch=false` pasa.

- [✅] **7. Verificación visual**
  - Archivos: ninguno.
  - Cambio: servidor de desarrollo y capturas a 320, 375, 425, 768, 1024, 1440 y 1920 px; comprobar escritorio y móvil con Tab.
  - Verificación: sin scroll horizontal, título en 2 líneas en móvil y 1 en escritorio, botón ≥ 44 px, vídeo 16:9, salpicaduras sin tapar contenido, foco visible.

- [✅] **8. Comprobación final**
  - Archivos: ficheros tocados.
  - Cambio: `npx prettier --check` en ellos, tests y build.
  - Verificación: todo en verde.

## Decisiones

- **Botón con borde negro**: el amarillo sobre verde da ≈ 1,2:1. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Hero verde sobre tema oscuro y decoración SVG local**. _Candidata a ADR → /agents_wiki/front/ADR.md_

## Documentación

- `/agents_wiki/front/diseno.md`: hero verde, `c-button--on-accent`, decoración y contraste.
- `/agents_wiki/front/estilos.md`: variante nueva y estilos de `inicio`.
- `/agents_wiki/front/i18n.md`: claves `inicio.*`.
- `/agents_wiki/front/arquitectura.md`: solo si cambia algo.
- `/agents_wiki/index.md`: descripciones de las páginas cambiadas.

### ADR propuestos

```markdown
## ADR-21 · El hero es una sección verde con decoración SVG local
**Contexto:** la web es oscura, pero el logotipo es verde con salpicaduras negras y la primera sección debe transmitir esa identidad.
**Decisión:** Inicio usa fondo `--color-bg-accent` con texto negro, botón `c-button--on-accent` (amarillo con borde negro) y salpicaduras SVG locales decorativas en `public/images/decoracion/`.
**Alternativas descartadas:** fondo oscuro con acento verde (pierde identidad); fondo raster (peso y no escala); botón amarillo sin borde (contraste ≈ 1,2:1).
**Consecuencias:** la sección es una excepción visual al tema oscuro; se comprueba con el contraste y sin scroll horizontal a todos los anchos.
```

## Dudas pendientes

- Imágenes definitivas (salpicaduras y `portada-video.webp`): hoy son grises provisionales; el usuario las pasará y se sustituirán por nombre.
- Id real del vídeo.
- Título accesible exacto del vídeo.
- Imágenes de referencia no recibidas.

## Descartado

- Animaciones, `100vh`, fondo raster, miniatura de `ytimg.com`.

## Fuera de alcance

Otras secciones, formulario, pie, router y cambios en los componentes multimedia.
