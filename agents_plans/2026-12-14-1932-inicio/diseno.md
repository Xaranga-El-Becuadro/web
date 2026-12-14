---
type: plan
description: Estructura, estilos, variante de botón, SVG decorativos, claves i18n y tests del hero de Inicio.
sources:
  - resource: analisis.md
---

# Diseño: sección Inicio (Hero)

Cómo se construye el hero reutilizando `youtube-player`, `c-button` y los tokens.

## Intención

Máximo impacto visual con el mínimo código nuevo: una feature, una variante de botón y dos SVG. Ante la duda, prima: no cargar YouTube antes del clic, no recortar contenido y no crear scroll horizontal.

## Contexto

[Especificación](especificacion.md), [análisis](analisis.md) y [diseño web](diseno/diseno-web.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md). Antes de escribir código, consultar la documentación vigente de Angular con Context7.

## Visión general

```
features/inicio/  inicio.ts · inicio.html · inicio.scss · inicio.spec.ts · inicio.data.ts
styles/s04_components/_c-button.scss   + variante --on-accent
public/images/decoracion/              salpicadura-superior.svg · salpicadura-inferior.svg
public/i18n/{es,ca}.json               inicio.titulo · presupuesto · videoTitulo
```

- `inicio.ts`: standalone, `OnPush`; importa `TranslatePipe` y `YoutubePlayer`; expone `video = VIDEO_INICIO`.
- `inicio.html`: `<section class="inicio" aria-labelledby="inicio-titulo">`; dos `<img alt="" aria-hidden="true">` decorativas; `.l-container` con `h1#inicio-titulo.inicio__titulo` (dos `span`, «XARANGA» y «EL BECUADRO», con espacio entre ellos), `a.c-button.c-button--primary.c-button--lg.c-button--on-accent[href="#contacto"]` con texto y flecha SVG `aria-hidden`, y `app-youtube-player` con `videoId`, `miniatura` y `titulo` traducido.
- `inicio.scss` (BEM, tokens): fondo `--color-bg-accent`, `position: relative`, `overflow: clip`, `padding-top: calc(var(--header-height) + var(--space-6))`, sin altura fija ni `100vh`. Título en `--color-text-inverse`, centrado, `font-size: clamp(2.75rem, 1rem + 9vw, 7.5rem)`; cada `span` `display:block; white-space:nowrap` en móvil y `inline` desde `lg`. Botón centrado. Vídeo centrado, ancho del contenedor, margen superior `--space-7`. Salpicaduras `position:absolute; pointer-events:none; z-index:0` de ancho `clamp(8rem, 25vw, 22rem)`; contenido `z-index:1`.
- `c-button--on-accent`: fondo `--color-secondary`, texto y borde `--color-black`, hover `--color-secondary-dark`, `:focus-visible` con `outline` negro de 3 px y offset 2 px.
- SVG: solo trazados negros (manchas, gotas, chorreones al estilo del logo), `viewBox`, < 15 KB, sin texto, imágenes embebidas ni scripts. La inferior puede ser la superior espejada con CSS.

## Cambios en datos

`inicio.data.ts`: `VIDEO_INICIO = { videoId: null, miniatura: '/images/inicio/portada-video.webp' }`. El id real lo aporta el usuario. i18n: se añaden `inicio.presupuesto` («Pide presupuesto» / «Demana pressupost») e `inicio.videoTitulo`; se retiran `inicio.subtitulo` e `inicio.video` si Grep confirma que nadie los usa; `inicio.titulo` es igual en ambos idiomas.

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **El hero es una sección verde dentro del tema oscuro**: es la identidad del logo y destaca como apertura. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Decoración con SVG locales y `<img>` decorativas**: ligeros, escalables y sin JS. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Imágenes ausentes → ficheros grises provisionales con el nombre definitivo** (decisión del usuario): las salpicaduras SVG y `portada-video.webp` se crean en gris y se sustituirán cuando el usuario aporte las reales, sin cambios de código.
- **Autoplay del player activado**: solo actúa tras el clic del usuario.

## Dudas pendientes

- Id de vídeo, portada y título accesible exacto.

## Descartado

- Fondo raster (peso, no escala); animación o parallax (el sistema no usa `@keyframes`); `100vh` o `min-height` (recortes); miniatura desde `ytimg.com` (privacidad, ADR-17); iframe al entrar.

## Fuera de alcance

Cambios en `youtube-player`, `imagen`, `placeholder` o `visor-imagen`; resto de secciones.
