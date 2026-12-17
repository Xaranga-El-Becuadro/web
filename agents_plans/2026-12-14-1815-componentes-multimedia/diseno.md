---
type: plan
description: Contratos públicos, estados y funcionamiento de placeholder, imagen, youtube-player y visor-imagen, claves i18n, tests, rendimiento y privacidad.
sources:
  - resource: analisis.md
---

# Diseño: componentes multimedia

Define cómo se construyen los cuatro componentes de `src/app/shared/ui/` y cómo se sustituye el reproductor de vídeo local.

## Intención

Que cada pieza sea pequeña, genérica y verificable sin red, y que las features futuras solo tengan que pasar inputs. Cualquier duda al implementar se resuelve a favor de: no conectar con YouTube antes del clic, no mover el layout y no depender de `features`.

## Contexto

- [Especificación](especificacion.md), [análisis](analisis.md) y [diseño web](diseno/diseno-web.md).
- Wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [diseño](/agents_wiki/front/diseno.md), [i18n](/agents_wiki/front/i18n.md).
- Documentación de Angular consultada: `DomSanitizer.bypassSecurityTrustResourceUrl` solo con URLs construidas de forma controlada; `NgOptimizedImage` descartada.

## Visión general

```
shared/ui/
├── multimedia.model.ts          Proporcion, PROPORCIONES, ImagenVisor, validación del id
├── componentes/
│   ├── placeholder/             (existe, se evoluciona)
│   ├── imagen/                  (nuevo) usa placeholder
│   └── youtube-player/          (nuevo) usa placeholder
└── dialogos/
    └── visor-imagen/            (existe, se reescribe)
```

Cada componente tiene `.ts`, `.html`, `.scss` y `.spec.ts`, es standalone, `OnPush`, con signals y `input()`/`output()`. Solo importan de `shared/ui` y de librerías (`@angular/*`, `@ngx-translate/core`).

### `multimedia.model.ts`

- `type Proporcion = \`${number}/${number}\``.
- `PROPORCIONES`: `video: '16/9'`, `horizontal: '16/9'`, `vertical: '9/16'`, `grupal: '3/2'`, `servicio: '4/5'`, `cuadrada: '1/1'`, `logotipo: '2/1'`.
- `interface ImagenVisor { readonly origen: string; readonly alt: string }`.
- `idYoutubeValido(id: string | null | undefined): id is string`: `/^[A-Za-z0-9_-]{11}$/`. Es el único sitio que conoce el formato.

### Placeholder (`app-placeholder`)

| Input | Tipo | Por defecto |
|---|---|---|
| `tipo` | `'imagen' \| 'video'` | `'imagen'` |
| `descripcion` | `string \| null` | `null` |
| `dimensiones` | `string \| null` | `null` (por ejemplo «1200×675 px») |
| `proporcion` | `Proporcion \| null` | `null`: 3/2 imagen y 16/9 vídeo |

- Sin outputs. El host aplica `aspect-ratio` mediante una variable CSS `--proporcion`.
- Icono SVG inline con `currentColor` según el tipo (imagen o cámara/play), con `aria-hidden="true"`.
- Con `descripcion`: `role="img"` y `aria-label`; el texto se muestra bajo el icono. Sin ella: decorativo, `aria-hidden="true"`, sin texto.
- Nunca es un botón ni enlace, ni lleva `tabindex`.
- `etiqueta` obligatoria desaparece; `galeria` pasa a `descripcion`.

### Imagen (`app-imagen`)

| Input | Tipo | Por defecto |
|---|---|---|
| `origen` | `string \| null` | `null` |
| `alt` | `string` (obligatorio) | |
| `proporcion` | `Proporcion` | `PROPORCIONES.horizontal` |
| `ajuste` | `'cover' \| 'contain'` | `'cover'` |
| `prioridad` | `boolean` | `false` |
| `ampliable` | `boolean` | `false` |

Output: `ampliar: void`.

Estado interno (signals): `estado: 'cargando' \| 'cargada' \| 'error'`, que se reinicia con un `effect` cuando cambia `origen`.

- Sin `origen` (o con cadena vacía): estado `error` equivalente a «sin imagen»; se pinta `app-placeholder` y **no hay `<img>`**, así que no hay petición.
- Con `origen`: `<img>` con `loading` (`eager` si `prioridad`, `lazy` si no), `fetchpriority="high"` si `prioridad`, `decoding="async"`, `[alt]`, `[style.object-fit]`. Los eventos `load` y `error` actualizan el estado.
- El contenedor lleva `aspect-ratio`, ancho 100 % y el fondo del placeholder mientras carga; así no hay salto.
- En `error` se muestra `app-placeholder` con `multimedia.imagenNoDisponible` (o `multimedia.errorCarga`) como descripción.
- `ampliable` y estado `cargada`: la imagen va dentro de un `<button type="button">` con `aria-label` `multimedia.ampliar` y se emite `ampliar` al pulsarlo. En cualquier otro estado no hay botón.
- No importa `visor-imagen` ni la galería.

### Youtube-player (`app-youtube-player`)

| Input | Tipo | Por defecto |
|---|---|---|
| `videoId` | `string \| null` | `null` |
| `titulo` | `string` (obligatorio) | |
| `miniatura` | `string \| null` | `null` |
| `proporcion` | `Proporcion` | `PROPORCIONES.video` |
| `autoplay` | `boolean` | `true` |

Sin outputs. Estados derivados con `computed`:

1. **Sin vídeo** (`idYoutubeValido(videoId())` es falso): `app-placeholder tipo="video"` con `titulo` como descripción y la proporción; sin iframe, sin enlace y sin peticiones.
2. **Facade** (id válido, `activado = false`): miniatura local (`<img>`, `loading="lazy"`) o, si no hay miniatura o falla, fondo provisional; botón `<button type="button">` centrado con `aria-label` `multimedia.reproducir` más el título; enlace secundario «Ver en YouTube».
3. **Activado** (`activado = true`): se sustituye la miniatura por `<iframe>` en el mismo contenedor, con las mismas dimensiones.

- `activado` es un signal. Un `effect` lo pone a `false` cuando cambia `videoId`, lo que destruye el iframe anterior y vuelve a la miniatura. El iframe se crea solo con `@if (activado())`.
- URL del iframe, `computed` que solo se evalúa si el id es válido y `activado`: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1` más `&autoplay=1` si `autoplay()`. Se envuelve con `DomSanitizer.bypassSecurityTrustResourceUrl` **únicamente** sobre esa cadena. El dominio y la ruta son constantes del fichero; `videoId` no puede aportar nada que no sea un id.
- Atributos del iframe: `[title]="titulo()"`, `allow="autoplay; encrypted-media; picture-in-picture; fullscreen"`, `allowfullscreen`, `referrerpolicy="strict-origin-when-cross-origin"`, `frameborder="0"` omitido (obsoleto), sin `sandbox` (rompería el reproductor y los permisos ya están acotados por `allow`).
- Foco: tras activar, el foco pasa al iframe (`viewChild` + `afterNextRender`) para que quien usa teclado o lector no se quede en un botón que ya no existe.
- Enlace «Ver en YouTube»: `<a href="https://www.youtube.com/watch?v=<id>" target="_blank" rel="noopener noreferrer">`. Se muestra siempre que el id sea válido, también con el iframe activo. Es un enlace: no abre conexión hasta que se pulsa.
- Fallo de miniatura (`error` de `<img>`): fondo provisional con el botón; no cambia a placeholder porque el vídeo sigue siendo reproducible.

#### Errores y límites

| Escenario | Tratamiento |
|---|---|
| Id vacío o inválido | Placeholder de vídeo, sin iframe ni peticiones |
| URL completa u otro texto en `videoId` | Inválido → placeholder; nunca llega al iframe |
| Miniatura inexistente o que falla | Fondo provisional con botón funcional |
| Vídeo eliminado, privado o con inserción deshabilitada | No detectable de forma fiable; el enlace «Ver en YouTube» es la salida |
| Fallo de conexión | No detectable dentro del iframe; mismo enlace |

### Visor-imagen (`app-visor-imagen`)

| Input | Tipo | Por defecto |
|---|---|---|
| `imagenes` | `readonly ImagenVisor[]` | `[]` |
| `indice` | `number` | `0` (índice inicial) |

Output: `cerrado: void`. Método público: `abrir(indice?: number, disparador?: HTMLElement)`.

- Plantilla: `<dialog>` nativo (`viewChild`), con botón cerrar, botones anterior y siguiente, `<img>` con `object-fit: contain` y un contador accesible.
- `abrir()` llama a `showModal()`. Con `imagenes` vacía no abre. El índice se normaliza al rango de la colección.
- Cierre: botón, `Escape` (evento `cancel`, que se redirige a `cerrar()`) y clic sobre el propio `<dialog>` (fondo) cuando `event.target === dialog`; el clic dentro de la imagen no cierra.
- Navegación **circular**: `siguiente` en la última vuelve a la primera y `anterior` en la primera va a la última. Teclado: `ArrowLeft` y `ArrowRight` mientras está abierto. Con una sola imagen, o ninguna, no se pintan los botones ni el contador.
- Scroll: al abrir se guarda `document.documentElement.style.overflow` y se pone `hidden`; al cerrar (y en `DestroyRef`, si se destruye abierto) se restaura el valor previo.
- Foco: `showModal()` lleva el foco al diálogo y `close()` lo devuelve al elemento que abrió. Como respaldo, `abrir()` guarda `document.activeElement` (o `disparador`) y, al cerrar, lo enfoca si sigue en el documento.
- Texto de interfaz con claves `multimedia.cerrar`, `multimedia.anterior` y `multimedia.siguiente`. Desaparece el input `etiquetaCerrar`.
- Los listeners de teclado se registran solo mientras está abierto y se retiran al cerrar y al destruir.

### i18n

Grupo nuevo, idéntico en `es.json` y `ca.json`:

```json
"multimedia": {
  "imagenNoDisponible": "...",
  "videoNoDisponible": "...",
  "cerrar": "...",
  "anterior": "...",
  "siguiente": "...",
  "ampliar": "...",
  "reproducir": "...",
  "verEnYoutube": "...",
  "errorCarga": "..."
}
```

`placeholder.imagen` solo se retira si una comprobación con Grep demuestra que ya no lo usa nadie. Los textos específicos (alt, título del vídeo) llegan por input desde la feature.

### Consumidores

- `inicio`: `<app-youtube-player [titulo]="'inicio.video' | translate" />`, sin `videoId`; su spec comprueba `app-youtube-player`.
- `galeria`: en el `@switch`, el caso `video` usa `app-youtube-player` y el `@default` usa `app-imagen` con `[alt]`; `[origen]` no se pasa mientras `ElementoGaleria.origen` sea `null`. El modelo y el `.data.ts` no cambian.

## Cambios en datos

- Ninguno en modelos de features.
- `public/i18n/es.json` y `ca.json`: grupo `multimedia`.
- `public/`: se retira `videos/`; se crean `images/galeria/miniaturas/.gitkeep` e `images/decoracion/.gitkeep`.

## Estrategia de testing

Vitest con jsdom, sin red. Se evita cualquier dependencia de YouTube: los tests solo inspeccionan atributos y el DOM.

- **Placeholder:** creación; `imagen` y `video` con su icono; descripción opcional (con ella `role="img"`, sin ella `aria-hidden`); proporción aplicada.
- **Imagen:** con ruta se renderiza un `<img>` con `alt`; sin ruta no hay `<img>` y sí placeholder; error de carga (`dispatchEvent(new Event('error'))`) muestra el placeholder; cambio de ruta reinicia el estado; `alt`; `ampliar` se emite solo si `ampliable` y está cargada; `loading` y `fetchpriority` según `prioridad`.
- **Youtube-player:** id válido e inválido (vacío, corto, con URL completa, con caracteres como `<>` o `/`); placeholder sin id; miniatura y botón; sin `iframe` al inicio; `iframe` solo tras el clic; `src` exacto con `youtube-nocookie.com/embed/<id>`; `allowfullscreen` y `allow`; `title`; cambio de id destruye el iframe y reinicia; botón con nombre accesible; error de miniatura mantiene el botón; enlace «Ver en YouTube» con `target` y `rel`; no se crea ningún `iframe` ni `<link>` externo antes del clic.
- **Visor-imagen:** `HTMLDialogElement.prototype.showModal` y `close` se simulan con `vi.fn` y se restauran en `afterEach`. Apertura y cierre; Escape (`cancel`); clic en el fondo cierra y clic en la imagen no; navegación circular y flechas; una sola imagen sin controles; colección vacía no abre; scroll bloqueado y restaurado, también al destruir; foco devuelto al disparador.
- **Consumidores:** specs de `inicio` y `galeria` actualizados.
- Paridad de claves: la cubre `i18n-paridad.spec.ts`.

## Rendimiento y privacidad

- Sin conexión con YouTube hasta el clic: sin iframe, sin `<link rel="preconnect">`, sin miniaturas de `i.ytimg.com`.
- Tras el clic se conecta con `www.youtube-nocookie.com` y los dominios que YouTube cargue dentro del iframe (por ejemplo `i.ytimg.com`, `googlevideo.com`). `youtube-nocookie.com` evita guardar cookies hasta que se reproduce, pero **no basta por sí solo para cumplir la normativa**: la revisión de privacidad posterior debe decidir el aviso o consentimiento. El enlace «Ver en YouTube» solo conecta al pulsarlo.
- Un único iframe por vídeo activado y solo tras interactuar; el anterior se destruye al cambiar el id.
- Imágenes con `loading="lazy"` por defecto y `decoding="async"`; solo `prioridad` fuerza la carga inmediata.
- Espacio reservado con `aspect-ratio` en todos los estados, sin dimensiones fijas.
- Sin observadores ni listeners permanentes: los de teclado del visor solo existen abierto y se liberan al destruir.

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **Un único sitio valida los ids de YouTube (`idYoutubeValido`):** si cambia el formato, se corrige en un lugar.
- **`DomSanitizer` solo sobre la URL construida con el dominio fijo y el id validado:** nunca sobre texto recibido.
- **El iframe no lleva `sandbox`:** `sandbox` impediría el reproductor integrado o exigiría permisos que lo anulan; los permisos se limitan con `allow` y `referrerpolicy`.
- **`referrerpolicy="strict-origin-when-cross-origin"`:** YouTube puede rechazar la inserción si no recibe el origen.
- **El visor es un `<dialog>` nativo con `showModal()`:** da foco, `Escape`, capa superior y `::backdrop` sin librerías. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Navegación circular del visor:** decisión del usuario.
- **El texto de interfaz va en `shared/ui` con claves `multimedia.*`:** evita que cada feature repita las mismas etiquetas.
- **Facade de YouTube con dominio nocookie, sin API:** _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`<img>` nativo en lugar de `NgOptimizedImage`:** _Candidata a ADR → /agents_wiki/front/ADR.md_

## Dudas pendientes

- Nada abierto.

## Discrepancias

- Ninguna con los planes anteriores.

## Descartado

- `NgOptimizedImage`: sin CDN, `srcset` ni SSR no aporta, y exige `fill` o ancho y alto.
- Iconos como ficheros en `public/icons/`: peticiones extra y rutas que mantener.
- Obtener la miniatura de `i.ytimg.com`: es una conexión previa a la interacción.
- `enablejsapi` y la IFrame Player API: permitiría detectar errores, pero carga un script de terceros; no hay necesidad justificada.
- Gestos táctiles de deslizamiento en el visor.

## Fuera de alcance

- Los modelos definitivos de `inicio` y `galeria`.
- Tests e2e de multimedia: se plantean cuando haya un consumidor real del visor y recursos definitivos.
- El aviso o consentimiento de privacidad.
