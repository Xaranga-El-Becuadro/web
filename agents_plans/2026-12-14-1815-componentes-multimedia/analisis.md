---
type: plan
description: Estado actual de los componentes multimedia, qué hay que cambiar, flujos de uso, restricciones del iframe de terceros y riesgos.
sources:
  - resource: especificacion.md
---

# Análisis: componentes multimedia

Analiza qué existe en `shared/ui`, qué consumen `inicio` y `galeria` y qué restricciones condicionan los cuatro componentes.

## Intención

Saber exactamente qué se reutiliza, qué se sustituye y qué se crea, y qué límites impone YouTube y el navegador, antes de diseñar. Evita crear un componente duplicado o romper a los consumidores actuales.

## Contexto

- [Especificación](especificacion.md) y wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [diseño](/agents_wiki/front/diseno.md), [i18n](/agents_wiki/front/i18n.md), [ADR](/agents_wiki/front/ADR.md) (último: ADR-16).
- Tests con Vitest y jsdom (`vitest/globals`).

## Situación actual

| Pieza | Estado | Qué cambia |
|---|---|---|
| `shared/ui/componentes/placeholder/` | `tipo` (`imagen`/`video`) y `etiqueta` obligatoria; `aspect-ratio` fijo en CSS (4/3 y 16/9); sin icono ni descripción opcional; `role="img"` siempre | Se evoluciona: icono, descripción y dimensiones opcionales, proporción por input, decorativo sin descripción |
| `shared/ui/componentes/reproductor-video/` | `<video>` con `origen` local; placeholder si no hay origen | Se elimina; lo sustituye `youtube-player` |
| `shared/ui/dialogos/visor-imagen/` | `div role="dialog"`; inputs `origen`, `descripcion`, `etiquetaCerrar`; sin colección, foco ni scroll | Se reescribe con `<dialog>` |
| `shared/ui/componentes/imagen/` | No existe | Se crea |
| `shared/ui/componentes/youtube-player/` | No existe | Se crea |
| `features/inicio/` | Usa `app-reproductor-video` y su spec lo comprueba | Usa `app-youtube-player` |
| `features/galeria/` | Usa `app-reproductor-video` y `app-placeholder` según `tipo` | Usa `app-youtube-player` y `app-imagen`; el modelo y el `.data.ts` no cambian |
| `public/videos/{inicio,galeria}/` | Solo `.gitkeep` | Se retiran |
| `public/images/galeria/miniaturas/`, `images/decoracion/` | No existen | Se crean con `.gitkeep` |
| `public/i18n/*.json` | Existe `placeholder.imagen` (sin uso comprobado) | Grupo `multimedia.*` nuevo |

## Datos y entidades implicados

- `Proporcion`: cadena `"<ancho>/<alto>"`, con constantes para las siete usadas. Se define en `shared/ui/multimedia.model.ts`.
- `ImagenVisor`: `{ origen: string; alt: string }`, contrato del visor, sin datos de la xaranga.
- Los datos de cada feature (`*.data.ts`) siguen con claves de traducción; los componentes reciben el texto ya traducido por input.

## Flujos y casos de uso

- **Sin recursos:** una sección pone `app-imagen` o `app-youtube-player` sin ruta ni id y ve un placeholder con la proporción final.
- **Imagen real:** con ruta, reserva el espacio, carga de forma diferida y, si falla, cae al placeholder; si cambia la ruta, se reintenta.
- **Vídeo:** id válido → miniatura (o fondo provisional) con botón → clic → iframe en el mismo contenedor y foco en él. Cambio de id → se destruye el iframe y se muestra la miniatura del nuevo.
- **Ampliar foto:** `app-imagen` emite `ampliar`; la feature abre `app-visor-imagen` con la colección y el índice.

## Restricciones

- El iframe de YouTube es de terceros: no se pueden detectar de forma fiable un vídeo eliminado, privado o con inserción deshabilitada, ni un fallo de red dentro del reproductor. Sin YouTube Data API no se puede saber antes.
- `autoplay` solo funciona tras un gesto del usuario; el clic en el botón lo cumple.
- jsdom no implementa `HTMLDialogElement.showModal` ni `close` de forma completa, ni carga imágenes: los tests simulan ambos.
- `shared/ui` solo importa otros elementos de `shared/ui` y librerías; no `features` ni `shared/common`.
- No se instalan dependencias.

## Riesgos

- **Layout shift:** si un componente no reserva el espacio por `aspect-ratio`. Mitigación: el contenedor lo fija siempre, también en carga y error.
- **Scroll bloqueado para siempre:** si el visor se destruye abierto. Mitigación: restaurar en `DestroyRef`.
- **Fuga de privacidad antes de interactuar:** cualquier `<iframe>`, `<link>` o miniatura remota. Mitigación: miniatura local y sin iframe hasta el clic.
- **Cambio del formato de ids de YouTube:** la validación de 11 caracteres podría quedarse corta; se centraliza en una función para cambiarla en un solo sitio.
- **Contraste del botón de reproducción sobre cualquier miniatura:** se resuelve con un círculo de fondo sólido de los colores corporativos.

## Decisiones

- **`<img>` nativo en lugar de `NgOptimizedImage`:** no hay CDN, `srcset` generado ni SSR, y la directiva exige `fill` o ancho y alto fijos. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Evolucionar `placeholder` en vez de crear otro:** ya está en `shared/ui` y lo consume `galeria`.
- **Borrar `reproductor-video`:** un `<video>` con MP4 contradice la decisión de alojar los vídeos en YouTube.
- **Borrar `public/videos/`:** solo contiene `.gitkeep`; se recomprueba antes de retirarlo.

## Dudas pendientes

- Nada abierto.

## Discrepancias

- Ninguna con los planes anteriores. Pequeña nota sobre [arquitectura](/agents_wiki/front/arquitectura.md): `shared/ui` pasará a usar `ngx-translate`, que es una librería, no una dependencia entre capas del proyecto; no incumple la regla.

## Descartado

- `NgOptimizedImage`: ver Decisiones.
- Mantener `reproductor-video` como alternativa: dos reproductores confunden y uno sería código muerto.

## Fuera de alcance

- Los modelos definitivos de `inicio` y `galeria`.
- Medir el rendimiento real con recursos definitivos.
