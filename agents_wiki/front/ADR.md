---
description: Decisiones técnicas no obvias de la web y alternativas descartadas
---

# Decisiones de la web

## ADR-01 · La navegación usa anclas HTML sin Angular Router

- **Contexto:** la web es una sola página con seis secciones y no necesita URL propias por sección.
- **Decisión:** la cabecera enlaza con `#inicio`, `#nosotros`, etc. y el scroll suave se hace con CSS.
- **Alternativas descartadas:** Angular Router con rutas por sección: añade configuración y dependencias sin aportar nada a una página única.
- **Consecuencias:** no existen `app.routes.ts` ni `RouterOutlet`. Cada sección de `app.html` debe llevar su `id`, y `scroll-padding-top` evita que la cabecera fija tape el destino.

## ADR-02 · Los datos son archivos TypeScript estáticos

- **Contexto:** la web es pública y de solo lectura; la gestión privada pertenece a otro repositorio.
- **Decisión:** los datos viven en `*.data.ts` dentro de cada feature, con claves de traducción.
- **Alternativas descartadas:** backend o base de datos, y servicios HTTP de negocio: complejidad y coste de mantenimiento innecesarios para el contenido actual.
- **Consecuencias:** cambiar un dato exige una nueva compilación y despliegue. No hay carpeta `api/` ni repositorios.

## ADR-03 · La contratación se hace por WhatsApp sin servidor

- **Contexto:** el objetivo de la web es facilitar la contratación de actuaciones y no hay backend.
- **Decisión:** el formulario genera un enlace `wa.me` con el mensaje codificado, construido en `features/contacto/servicios/whatsapp.ts`.
- **Alternativas descartadas:** envío por correo o formulario con servidor: requieren backend.
- **Consecuencias:** el presupuesto se cierra por chat. El teléfono se configura en `core/config/contacto.config.ts`.

## ADR-04 · La internacionalización se resuelve en tiempo de ejecución con ngx-translate

- **Contexto:** la web debe estar en castellano y valenciano y cambiar de idioma sin recargar.
- **Decisión:** ngx-translate con ficheros JSON en `public/i18n/`.
- **Alternativas descartadas:** `@angular/localize`: genera una compilación por idioma y no cambia de idioma sin recargar.
- **Consecuencias:** cada clave se mantiene en `es.json` y `ca.json`; un texto sin clave se vería sin traducir.

## ADR-05 · Las features no se importan entre sí

- **Contexto:** cada sección debe poder cambiarse sin afectar a las demás.
- **Decisión:** `features` solo importa `shared` y `core`; `shared` no importa `features`; `core` no importa nada de la aplicación.
- **Alternativas descartadas:** compartir componentes directamente entre features: crea acoplamiento y riesgo de dependencias circulares.
- **Consecuencias:** lo que usen dos features se sube a `shared`. Detalle en [arquitectura](/agents_wiki/front/arquitectura.md).

## ADR-06 · `CLAUDE.md` solo importa `AGENTS.md`

- **Contexto:** Claude Code lee `CLAUDE.md` y, si existe, no lee `AGENTS.md` por su cuenta.
- **Decisión:** `/CLAUDE.md` contiene únicamente `@AGENTS.md`, de modo que las instrucciones viven en un solo sitio.
- **Alternativas descartadas:** no tener `CLAUDE.md`: se había pedido en el enunciado inicial del proyecto.
- **Consecuencias:** no se debe añadir contenido a `CLAUDE.md`; se edita `AGENTS.md`.

## ADR-07 · Los intentos fallidos se limitan a dos con Sonnet y uno con Opus

- **Contexto:** las skills de agentes pueden entrar en bucles al reintentar una tarea que falla.
- **Decisión:** como máximo 2 intentos con Sonnet y 1 con Opus (effort low); después se para e informa. Excepciones más estrictas: `do-plan-aplicar` no reintenta y `do-git-flow` reintenta una vez el push.
- **Alternativas descartadas:** sin límite, que puede repetir un error sin avanzar; escalar a Opus tras el primer fallo, que gasta más sin necesidad.
- **Consecuencias:** las skills remiten a `/AGENTS.md` para la regla general; ante un fallo el agente informa en lugar de seguir.

## ADR-08 · La wiki se organiza en dominio y front

- **Contexto:** el repositorio contiene solo la web; las carpetas `comun/` y `back/` serían carpetas sin contenido.
- **Decisión:** la wiki tiene `dominio/` y `front/`. `comun/` y `back/` no se crean mientras no haya más partes; las skills las aceptan si existen.
- **Alternativas descartadas:** crear `comun/` y `back/` vacías, y mantener `web/` como nombre de la parte, que no sigue la convención de la guía.
- **Consecuencias:** si se añade un backend, se crean `back/` y `comun/` y se actualizan `wiki.md` e `index.md`.

## ADR-09 · Los estilos no usan mixins de Sass

- **Contexto:** el sistema de estilos tenía tres mixins (`mq`, `motion-safe`, `motion-reduce`) para las media queries.
- **Decisión:** no se usan mixins; las media queries se escriben con `@media` directo, con `u.breakpoint()` para los anchos y `prefers-reduced-motion` para el movimiento.
- **Alternativas descartadas:** mantener los tres mixins existentes: el responsable del proyecto prefiere CSS y funciones simples, sin abstracciones de Sass.
- **Consecuencias:** `s01_utilities` solo contiene variables, breakpoints y funciones; cada media query se escribe completa.

## ADR-10 · Las fuentes se alojan en el propio sitio

- **Contexto:** la web usa Anton para titulares e Inter para texto, y se despliega como sitio estático.
- **Decisión:** `.woff2` del subconjunto `latin` en `public/fonts/` (Anton 400 e Inter variable de 400 a 700), con `font-display: swap`, su licencia OFL y `font-synthesis: none`.
- **Alternativas descartadas:** CDN de Google Fonts, que añade una dependencia externa y envía datos del visitante; paquete `@fontsource`, que añade dependencias npm.
- **Consecuencias:** añadir un peso o un alfabeto exige añadir su archivo y su `@font-face`.

## ADR-11 · El sitio tiene un único tema oscuro

- **Contexto:** la paleta corporativa define fondo negro y texto blanco por defecto.
- **Decisión:** un solo tema oscuro con `color-scheme: dark` y los verdes y amarillos como acentos.
- **Alternativas descartadas:** tema claro, o claro y oscuro con `prefers-color-scheme`: duplican el trabajo de estilos y de comprobación de contraste.
- **Consecuencias:** los fondos de acento llevan texto negro; no existe una variante clara de los tokens.

## ADR-12 · Bordes de controles y texto de placeholder se eligen por contraste

- **Contexto:** `--color-border` (`neutral-700`) da 1,66:1 sobre negro y el texto blanco sobre `--color-placeholder-bg` da 3,95:1, por debajo de AA.
- **Decisión:** los bordes de los controles usan `--color-border-strong` (5,32:1) y el texto de los placeholders usa `--color-text-on-placeholder` (negro, 5,32:1); `--color-border` solo se usa como separador decorativo.
- **Alternativas descartadas:** cambiar los colores de la paleta, que decide el usuario; texto blanco en los placeholders, que no pasa AA.
- **Consecuencias:** cada par nuevo de texto y fondo se comprueba contra la tabla de contraste de [Sistema de diseño](diseno.md).

## ADR-13 · El selector de idioma lleva un nombre accesible fijo y en su propia lengua

- **Contexto:** el selector muestra `ES` y `VAL`, que un lector de pantalla no pronuncia bien, y el nombre accesible debe contener el texto visible (WCAG 2.5.3).
- **Decisión:** cada botón lleva `aria-label` con el texto visible y el nombre del idioma en su propia lengua (`ES, Castellano`, `VAL, Valencià`) y `lang` propio, con claves `idioma.nombre.*` idénticas en ambos JSON.
- **Alternativas descartadas:** nombre traducido al idioma activo, porque cambia al conmutar y confunde al lector; solo `Castellano`/`Valencià`, porque no contiene el texto visible `ES`.
- **Consecuencias:** un idioma nuevo exige su clave `idioma.nombre.<código>`; el test de paridad de claves lo comprueba en los dos ficheros.

## ADR-14 · Una clave ausente en ambos idiomas se muestra vacía y se avisa por consola

- **Contexto:** una clave que falta en `ca` cae a `es`, pero una ausente en ambos mostraba la clave técnica al visitante.
- **Decisión:** un `MissingTranslationHandler` en `core/idioma/` devuelve `''` y hace `console.warn` con la clave.
- **Alternativas descartadas:** mostrar la clave, porque enseña texto técnico; un texto genérico fijo, porque oculta el fallo.
- **Consecuencias:** un texto vacío en pantalla indica una clave sin definir; el aviso en consola la nombra.

## ADR-15 · El responsive se prueba con Playwright en tres navegadores

- **Contexto:** jsdom no calcula layout ni tiene `IntersectionObserver`, y la cabecera debe funcionar sin desbordes en anchos de 320 a 1920 px.
- **Decisión:** pruebas e2e con `@playwright/test` en Chromium, Firefox y WebKit, en `e2e/`, con `npm run test:e2e` aparte de `npm test`.
- **Alternativas descartadas:** solo tests de Vitest con jsdom, porque no comprueban layout; un solo navegador, porque no cubre diferencias de WebKit y Firefox.
- **Consecuencias:** hay que ejecutar `npx playwright install` y la ejecución es más lenta; cada comprobación de ancho nueva va en `e2e/`. El test de foco con Tab se salta en WebKit, que no enfoca enlaces con Tab por defecto.

## ADR-16 · La sección activa se detecta con IntersectionObserver y el menú móvil es un panel desplegable

- **Contexto:** la cabecera fija debe marcar la sección visible sin penalizar el scroll y el menú móvil debe cerrarse de forma predecible.
- **Decisión:** un `IntersectionObserver` sobre las secciones, descontando la altura de la cabecera, alimenta un signal; el menú móvil es un panel bajo la cabecera, sin overlay ni bloqueo de scroll.
- **Alternativas descartadas:** eventos `scroll` con `getBoundingClientRect`, por el trabajo continuo en el hilo principal; overlay a pantalla completa, por la lógica extra de scroll y de foco.
- **Consecuencias:** una sección nueva con enlace se añade a las anclas observadas; el panel cerrado se oculta con `visibility` para sacar sus enlaces del orden de tabulación.

## ADR-17 · Los vídeos se alojan en YouTube y se cargan con facade

- **Contexto:** no se almacenan vídeos locales y un iframe de YouTube conecta con servidores de terceros nada más cargarse.
- **Decisión:** `youtube-player` muestra una miniatura local y un botón; el iframe de `https://www.youtube-nocookie.com/embed/<id>` se crea solo tras el clic, con el id validado y sin YouTube Data API ni librerías.
- **Alternativas descartadas:** MP4 locales, por peso y mantenimiento; iframe directo, porque conecta con YouTube antes de interactuar; miniaturas remotas de YouTube, por la misma razón; la IFrame Player API, que carga un script de terceros sin necesidad justificada.
- **Consecuencias:** los errores internos del vídeo no son detectables y el enlace «Ver en YouTube» es la salida; `youtube-nocookie.com` no garantiza por sí solo el cumplimiento normativo y la revisión de privacidad debe decidir el aviso.

## ADR-18 · Las imágenes usan `<img>` nativo y no NgOptimizedImage

- **Contexto:** las fotos son locales en `public/images/`, sin CDN ni SSR.
- **Decisión:** `imagen` usa `<img>` con `loading`, `decoding` y `fetchpriority` y reserva el espacio con `aspect-ratio`.
- **Alternativas descartadas:** `NgOptimizedImage`, porque exige `fill` o ancho y alto fijos y no aporta `srcset` ni preload sin loader ni SSR.
- **Consecuencias:** si se añade un CDN o SSR, se reconsidera.

## ADR-19 · El visor de imágenes es un `<dialog>` nativo

- **Contexto:** el visor necesita foco, Escape y capa superior, sin librerías.
- **Decisión:** `visor-imagen` usa `<dialog>` con `showModal()`, navegación circular, bloqueo de scroll sobre `<html>` y foco devuelto al disparador.
- **Alternativas descartadas:** `div` con `role="dialog"` y gestión manual del foco, y Angular Material o CDK, por complejidad y dependencias.
- **Consecuencias:** en jsdom `showModal` y `close` se simulan en los tests.

## ADR-20 · Los componentes multimedia traducen sus propios textos de interfaz

- **Contexto:** cerrar, anterior, siguiente, ampliar o reproducir se repetirían en cada feature.
- **Decisión:** `shared/ui` usa el pipe `translate` con claves `multimedia.*`; los textos de cada feature (alt, título del vídeo) llegan por input.
- **Alternativas descartadas:** pasar todas las etiquetas por input, porque cada consumidor repetiría los mismos textos.
- **Consecuencias:** `shared/ui` depende de `ngx-translate`, que es una librería y no una capa del proyecto; las claves se mantienen en los dos JSON.

## ADR-21 · El hero es una sección verde con decoración SVG local

- **Contexto:** la web es oscura, pero el logotipo es verde con salpicaduras negras y la primera sección debe transmitir esa identidad.
- **Decisión:** Inicio usa fondo `--color-bg-accent` con texto negro, botón `c-button--on-accent` (amarillo con borde negro) y salpicaduras SVG locales decorativas en `public/images/decoracion/`.
- **Alternativas descartadas:** fondo oscuro con acento verde, que pierde identidad; fondo raster, por peso y porque no escala; botón amarillo sin borde, por su contraste de 1,2:1 sobre el verde.
- **Consecuencias:** la sección es una excepción visual al tema oscuro (ADR-11); se comprueba el contraste y la ausencia de scroll horizontal a todos los anchos.
