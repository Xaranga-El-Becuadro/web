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
