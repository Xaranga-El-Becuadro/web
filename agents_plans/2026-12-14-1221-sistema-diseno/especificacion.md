---
type: plan
description: Definir y documentar el sistema de diseño de la web (paleta corporativa, tipografías locales, tokens, espaciados, breakpoints, estilos base y componentes CSS base, en un único tema oscuro y sin mixins) como base para rediseñar después las secciones.
---

# Especificación: sistema de diseño

Fase 2 del proyecto, plan 01. Crear el sistema de diseño de la web: paleta, tipografías, tokens y componentes CSS base documentados en la wiki, sin rediseñar todavía ninguna sección.

## Intención

La web tiene solo bases de estilos provisionales: seis capas SCSS, tokens de color verde y amarillo provisionales, tipografía del sistema, cinco componentes mínimos (`c-button`, `c-title`, `c-input`, `c-select`, `c-textarea`) y tres mixins. Falta el diseño visual definitivo, con estética moderna y festivalera en verde, amarillo, negro y blanco. Se define primero una base reutilizable para que las secciones se rediseñen después sin duplicar estilos ni usar valores sueltos.

## Contexto

- Arquitectura de estilos actual: [/agents_wiki/front/estilos.md](/agents_wiki/front/estilos.md) y `/src/styles/`.
- Tokens provisionales en `/src/styles/s03_base/_tokens.scss` (`--color-green`, `--color-yellow`, etc.), que esta paleta sustituye.
- Mixins actuales en `/src/styles/s01_utilities/_mixins.scss` (`mq`, `motion-safe`, `motion-reduce`), usados por `s03_base/_base.scss`, `s05_layouts/_l-grid.scss`, `s06_global/_g-visibility.scss` y `shared/common/cabecera/cabecera.scss`.
- Componentes existentes en `/src/styles/s04_components/`.
- Proyecto solo frontend, Mobile First, sin Angular Material, Bootstrap ni Tailwind.
- Paleta facilitada por el usuario:

```css
:root {
  /* Colores corporativos */
  --color-primary: #20e600;
  --color-primary-dark: #16b800;
  --color-primary-light: #65ff4d;
  --color-secondary: #ffdd00;
  --color-secondary-dark: #e6c700;
  --color-secondary-light: #ffec66;

  /* Colores neutros */
  --color-black: #000000;
  --color-neutral-900: #101010;
  --color-neutral-800: #1c1c1c;
  --color-neutral-700: #333333;
  --color-neutral-500: #808080;
  --color-neutral-300: #bdbdbd;
  --color-neutral-100: #f5f5f5;
  --color-white: #ffffff;

  /* Colores semánticos */
  --color-success: #22c55e;
  --color-error: #ef4444;
  --color-warning: #f59e0b;
  --color-info: #3b82f6;

  /* Fondos */
  --color-bg-primary: var(--color-black);
  --color-bg-secondary: var(--color-neutral-900);
  --color-bg-surface: var(--color-neutral-800);
  --color-bg-accent: var(--color-primary);

  /* Textos */
  --color-text-primary: var(--color-white);
  --color-text-secondary: var(--color-neutral-300);
  --color-text-inverse: var(--color-black);
  --color-text-accent: var(--color-secondary);

  /* Bordes */
  --color-border: var(--color-neutral-700);

  /* Botones */
  --color-button-primary-bg: var(--color-secondary);
  --color-button-primary-hover: var(--color-secondary-dark);
  --color-button-primary-text: var(--color-black);
  --color-button-secondary-bg: var(--color-black);
  --color-button-secondary-hover: var(--color-neutral-800);
  --color-button-secondary-text: var(--color-white);

  /* Placeholders multimedia */
  --color-placeholder-bg: var(--color-neutral-500);
}
```

## Quién lo usa

- Quien desarrolla la web: usa los tokens y las clases BEM en lugar de valores sueltos.
- El público de la web: ayuntamientos y comisiones, particulares, empresas y locales, y músicos y público general, que ven el resultado.

## Requisitos

Los quince puntos del alcance:

1. **Paleta de colores corporativos**: la facilitada arriba, como tokens de `:root`.
2. **Tipografías y fuentes locales**: dos fuentes propias (titulares y texto) en `public/fonts/`, con `font-display: swap` y solo los pesos necesarios.
3. **Jerarquía de títulos y textos**: escala para `h1`–`h6`, párrafo y texto pequeño, con tamaños, pesos e interlineado.
4. **Tokens de diseño**: CSS Custom Properties de color, tipografía, espaciado, radios, sombras y transiciones.
5. **Sistema de espaciados**: escala `--space-*` única, usada por componentes y layouts.
6. **Breakpoints responsive**: Mobile First, definidos como variables SCSS en `s01_utilities`.
7. **Variables y funciones SCSS**: en `s01_utilities`, sin mixins. Los `@include` actuales se sustituyen por `@media` directos con las variables de breakpoint y por `@media (prefers-reduced-motion)`.
8. **Reset y estilos base**: reset, tipografía base, foco visible y scroll suave.
9. **Botones y sus estados**: primario y secundario, con `hover`, `focus-visible`, `active` y `disabled`.
10. **Inputs, selects y textareas**: con estados `focus`, `error` y `disabled`.
11. **Contenedores y grids**: `l-container` y `l-grid`.
12. **Espaciado entre secciones**: `l-section`.
13. **Placeholders de imágenes y vídeos**: con `--color-placeholder-bg`, aplicados al componente `placeholder`.
14. **Transiciones y animaciones básicas**: tokens de duración y curva, respetando `prefers-reduced-motion`.
15. **Accesibilidad y contrastes**: WCAG AA (4,5:1 en texto normal y 3:1 en texto grande y elementos de interfaz) en cada par de colores de texto y fondo.

Además:

- Un único tema oscuro: fondo negro, texto blanco y verde y amarillo como acentos.
- Convenciones BEM (`c-`, `l-`, `g-`) y las seis capas SCSS actuales.
- Documentar el catálogo en una página de la wiki, con tabla de tokens y de clases.

## Criterios de aceptación

- [ ] La paleta corporativa está en tokens y sustituye a los provisionales.
- [ ] Las dos fuentes se sirven desde `public/fonts/` sin errores 404.
- [ ] Existe la jerarquía de títulos y textos.
- [ ] Los tokens de diseño cubren color, tipografía, espaciado, radios, sombras y transiciones.
- [ ] Existe una escala de espaciados y los componentes la usan.
- [ ] Los breakpoints están definidos como variables SCSS.
- [ ] No hay mixins en `src/styles/` ni `@include` en ningún SCSS; `_mixins.scss` no existe.
- [ ] El reset y los estilos base están definidos.
- [ ] Los botones tienen todos sus estados.
- [ ] Inputs, selects y textareas tienen sus estados.
- [ ] Existen contenedores, grids y espaciado entre secciones.
- [ ] Los placeholders de imagen y vídeo usan el token de placeholder.
- [ ] Hay transiciones y animaciones básicas y respetan `prefers-reduced-motion`.
- [ ] Cada par de colores de texto y fondo pasa el contraste AA.
- [ ] Todos los valores de diseño de los componentes salen de tokens.
- [ ] La wiki documenta tokens y componentes y está enlazada desde `index.md`.
- [ ] `npm run build` y `npm test -- --watch=false` pasan.

## Decisiones

- **Alcance: los quince puntos de la lista del usuario**: son la base reutilizable; las secciones se rediseñan después con ella.
- **Paleta corporativa facilitada por el usuario**: sustituye a los colores provisionales.
- **Un único tema oscuro**: la paleta define fondo negro y texto blanco por defecto. Sustituye a «solo tema claro».
- **Sin mixins**: preferencia del usuario. Se eliminan `_mixins.scss` y sus tres mixins y se usa `@media` directo. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Dos fuentes propias**: dan carácter festivalero sin depender de un servicio externo.
- **Documentación en la wiki, sin página visual en la app**: la web es pública y el catálogo es para quien desarrolla. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Contraste WCAG AA como requisito**: garantiza legibilidad con los acentos verde y amarillo. _Candidata a ADR → /agents_wiki/front/ADR.md_

## Dudas pendientes

- Fuentes concretas de titulares y de texto: se proponen en el análisis.
- Pares de la paleta que pueden no pasar AA (por ejemplo, texto blanco sobre `--color-primary`, o los colores semánticos sobre fondo oscuro): se comprueban en el análisis y, si fallan, se ajusta el uso, no la paleta.
- Valores concretos de la escala de espaciados y de los breakpoints (hoy `36`, `48`, `64` y `80rem`): se confirman en el análisis.
- Ruta de la página de la wiki del sistema (se propone `/agents_wiki/front/diseno.md`).
- Logotipo: no hay.

## Discrepancias

- Cambia esta especificación respecto a su versión anterior: se quitan `c-card`, `c-link`, `c-field` y `c-badge`, «solo tema claro» pasa a un único tema oscuro y la paleta provisional pasa a corporativa.
- La capa `s01_utilities` del repo incluye `_mixins.scss` (pedido en la arquitectura inicial); este plan la elimina por decisión del usuario. `estilos.md` la describe y habrá que actualizarla.
- El plan `rellenar-agentes` (tarea 8) corrige dos rutas de `web/` a `front/` en este fichero; sus enlaces siguen en `web/` hasta entonces.

## Descartado

- Tema claro, o claro y oscuro: duplica el trabajo; la paleta es oscura.
- Mixins: el usuario no quiere usarlos.
- Página visual de catálogo dentro de la app: la web es pública y el catálogo es para quien desarrolla.
- Fuente del sistema como solución final: no da la identidad festivalera pedida.

## Fuera de alcance

- Rediseñar las secciones (inicio, nosotros, servicios, galería, patrocinadores y contacto).
- Componentes `c-card`, `c-link`, `c-field` y `c-badge`: se hacen en un plan posterior.
- Animaciones definitivas.
- Logotipo e imágenes.
- Formulario de contratación y menú móvil.
