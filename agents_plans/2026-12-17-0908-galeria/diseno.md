---
type: plan
description: Cómo se hace la galería: modelo discriminado y datos con 7 elementos, signals para filtro y cantidad, índice del visor por id, swipe en el visor compartido, bloque de Instagram desde el config y claves i18n.
sources:
  - resource: analisis.md
---

# Diseño: sección Galería

Diseñar la galería dentro de `features/galeria` reutilizando los componentes multimedia, con un único cambio en el shared (swipe del visor).

## Intención

Que la galería sea una sola pieza pequeña y legible: datos tipados que se reordenan en un fichero, estado con signals, y los componentes multimedia haciendo todo el trabajo visual. Las fotos reales se activan añadiendo `ruta` en los datos.

## Contexto

- [Análisis](analisis.md), [especificación](especificacion.md).
- Wiki: [datos](/agents_wiki/front/datos.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md).
- Patrón del visor con `translate.stream` y `viewChild.required(VisorImagen)`: `src/app/features/nosotros/nosotros.ts`.

## Visión general

**Modelo (`galeria.model.ts`)**

```ts
export type FiltroGaleria = 'todo' | 'imagen' | 'video';

export interface ImagenGaleria {
  readonly id: string;
  readonly tipo: 'imagen';
  readonly ruta?: string;
  readonly claveAlt: string;
  readonly proporcion?: Proporcion;
}

export interface VideoGaleria {
  readonly id: string;
  readonly tipo: 'video';
  readonly idYoutube: string;
  readonly claveTitulo: string;
  readonly proporcion?: Proporcion;
}

export type ElementoGaleria = ImagenGaleria | VideoGaleria;
```

Sin `proporcion`, la imagen usa `PROPORCIONES.horizontal` (16/9) y el vídeo `PROPORCIONES.video` (16/9).

**Datos (`galeria.data.ts`)**: `ELEMENTOS_GALERIA = [...] as const satisfies readonly ElementoGaleria[]` con `actuacion-01…06` (sin `ruta`, `claveAlt: 'galeria.fotos.actuacion0N'`) y `video-cullera-2` (`idYoutube: 'k0BMZufJfhw'`, `claveTitulo: 'galeria.videoConcurso'`). El id del vídeo existente pasa de `video-1` a un id estable con nombre; el `idYoutube` no cambia. El orden del array decide el orden en la web, con vídeo y fotos intercaladas (p. ej. fotos 01, 02, vídeo, fotos 03…06). Comentario junto a los datos: al tener la foto, se añade `ruta: 'images/galeria/actuacion-0N.webp'`.

**Estado y derivados (`galeria.ts`)**

- `filtro = signal<FiltroGaleria>('todo')`, `cantidad = signal(PASO)` con `PASO = 4`.
- `filtrados = computed(...)`: filtra `ELEMENTOS_GALERIA` sin mutarlo.
- `visibles = computed(() => filtrados().slice(0, cantidad()))`.
- `hayMas = computed(() => filtrados().length > cantidad())`.
- `anuncio = computed(...)`: «Mostrando X de Y» (clave con parámetros).
- `cambiarFiltro(f)`: `filtro.set(f)` y `cantidad.set(PASO)`. `verMas()`: `cantidad.update(n => n + PASO)`.
- `imagenesVisor = computed(...)`: de `visibles()` solo las imágenes con `ruta`, como `ImagenVisor { origen, alt }` con alt traducido (`translate.stream` + `toSignal`, como Nosotros).
- `ampliar(id, disparador)`: índice = posición de `id` en las imágenes con `ruta` de `visibles()`; llama a `visor().abrir(indice, disparador)`.
- Plantilla: `@for (el of visibles(); track el.id)` con `@switch (el.tipo)`. `app-imagen` recibe `[origen]="el.ruta ?? null"`, `[alt]`, `[proporcion]`, `[ampliable]="!!el.ruta"` y `(ampliar)`. `app-youtube-player` recibe `[videoId]`, `[titulo]` y `[proporcion]`.
- Filtros: `<div role="group" [attr.aria-label]>` con tres `<button type="button" [attr.aria-pressed]>`.
- Foco de «Ver más»: tras `verMas()`, si `hayMas()` pasa a ser falso, se mueve el foco al primer elemento nuevo (`afterNextRender`); si no, el foco permanece en el botón. Región `aria-live="polite"` con `anuncio()`.

**Swipe en `visor-imagen` (cambio en shared)**: manejadores `pointerdown`/`pointerup` (o `pointercancel`) en la zona de la imagen del `<dialog>`; se guarda `x`/`y` iniciales y, al soltar, si `|dx| ≥ 50 px` y `|dx| > |dy|`, se llama a `siguiente()` (dx < 0) o `anterior()` (dx > 0). Solo con más de una imagen. `touch-action: pan-y` en el contenedor para no bloquear el scroll vertical. Tras un deslizamiento no se interpreta como clic en el fondo. Sin cambios en inputs ni outputs.

**Instagram**: `galeria.ts` busca `REDES_SOCIALES.find(r => r.id === 'instagram')` y expone `instagramUrl` (cadena o `null` si está vacía). `@if (instagramUrl())` pinta el bloque. `redes-sociales.config.ts` recibe `url: 'https://www.instagram.com/xarangaelbecuadro/'` solo en Instagram. Icono: SVG en línea dentro de la plantilla, con `aria-hidden="true"`.

**i18n** (en `es.json` y `ca.json`, mismas claves bajo `galeria`):

| Clave | es | ca |
|---|---|---|
| `titulo` | En directo | En directe |
| `filtros.etiqueta` | Filtrar contenido | Filtrar contingut |
| `filtros.todo` | Todo | Tot |
| `filtros.imagen` | Fotografías | Fotografies |
| `filtros.video` | Vídeos | Vídeos |
| `verMas` | Ver más | Veure més |
| `mostrando` | Mostrando {{visibles}} de {{total}} | Mostrant {{visibles}} de {{total}} |
| `vacio` | No hay contenido para este filtro. | No hi ha contingut per a este filtre. |
| `fotos.actuacion01…06` | Fotografía de una actuación de Xaranga El Becuadro (n) | Fotografia d'una actuació de Xaranga El Becuadro (n) |
| `videoConcurso` | (existente) | (existente) |
| `instagram.titulo` | ¿Quieres ver más? | Vols vore'n més? |
| `instagram.texto` | Síguenos en Instagram y entérate de nuestras próximas actuaciones. | Seguix-nos en Instagram i assabenta't de les nostres pròximes actuacions. |
| `instagram.boton` | Síguenos en Instagram | Seguix-nos en Instagram |

Se retira `galeria.imagenPendiente`. Para avisar de que el enlace de Instagram abre una pestaña nueva se añade `galeria.instagram.nuevaPestana` (es: «Se abre en una pestaña nueva»; ca: «S'obri en una pestanya nova») como `aria-label` complementario, en ambos idiomas.

## Cambios en datos

- `galeria.model.ts` y `galeria.data.ts` se reescriben (ver arriba).
- `redes-sociales.config.ts`: `url` de Instagram.
- `es.json` y `ca.json`: claves `galeria.*` nuevas y retirada de `imagenPendiente`.
- `visor-imagen`: swipe (código y test); sin cambio de API.

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **Modelo discriminado con `ruta?`**: `ruta` ausente significa placeholder; una sola constante activa la foto real. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`ampliable = !!ruta` y visor solo con fotos con `ruta`**: los placeholders y vídeos quedan fuera de la navegación del visor. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Índice del visor por `id`**: correcto con vídeos intercalados.
- **Swipe con pointer events y umbral de 50 px en el visor compartido**: sin dependencias, funciona en táctil y ratón y no cambia la API. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`PASO = 4` constante del componente**: evita números mágicos y lo hace fácil de cambiar.
- **Icono de Instagram como SVG en línea**: no hay sistema de iconos en `public/icons/` y no se añaden dependencias.
- **El id del vídeo existente pasa a un id estable con nombre; el `idYoutube` se conserva**: cumple «identificador estable».

## Dudas pendientes

- Nada.

## Descartado

- Estado de filtro y cantidad en un servicio: estado local de una sola sección.
- Un componente de filtros o de tarjeta: sin necesidad.
- Marcar fotos «destacadas» o tamaños mixtos: la spec pide rejilla uniforme.

## Fuera de alcance

- Lo ya excluido en la [especificación](especificacion.md) y el [análisis](analisis.md).
