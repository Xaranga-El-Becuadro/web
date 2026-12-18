---
description: Decisiones técnicas no obvias de la web y alternativas descartadas
---

# Decisiones de la web

## ADR-01 · La navegación usa anclas HTML sin Angular Router

- **Contexto:** la web es una sola página con cinco secciones y no necesita URL propias por sección.
- **Decisión:** la cabecera enlaza con `#inicio`, `#nosotros`, etc. y el scroll suave se hace con CSS.
- **Alternativas descartadas:** Angular Router con rutas por sección: añade configuración y dependencias sin aportar nada a una página única.
- **Consecuencias:** no existen `app.routes.ts` ni `RouterOutlet`. Cada sección de `app.html` debe llevar su `id`, y `scroll-padding-top` evita que la cabecera fija tape el destino.

## ADR-02 · Los datos son archivos TypeScript estáticos

- **Contexto:** la web es pública y de solo lectura; la gestión privada pertenece a otro repositorio.
- **Decisión:** los datos de negocio (servicios, galería, textos) viven en `*.data.ts` dentro de cada feature, con claves de traducción. La única excepción es la disponibilidad del calendario, que se consulta a un Worker de solo lectura (ADR-35).
- **Alternativas descartadas:** backend o base de datos y servicios HTTP para el contenido: complejidad y coste de mantenimiento innecesarios para el contenido actual.
- **Consecuencias:** cambiar un dato exige una nueva compilación y despliegue. No hay carpeta `api/` ni repositorios; el único servicio HTTP de negocio es `features/contacto/servicios/disponibilidad.ts`.

## ADR-03 · La contratación se hace por WhatsApp sin servidor

- **Contexto:** el objetivo de la web es facilitar la contratación de actuaciones y la solicitud del visitante no debe pasar por ningún servidor propio.
- **Decisión:** el formulario genera un enlace `wa.me` con el mensaje codificado, construido en `features/contacto/servicios/whatsapp.ts` y abierto por el visitante al pulsar el botón.
- **Alternativas descartadas:** envío por correo o formulario con servidor: requieren un servidor que reciba los datos del visitante.
- **Consecuencias:** el presupuesto se cierra por chat. El teléfono se configura en `core/config/contacto.config.ts`; sin un teléfono válido no se abre nada y el formulario avisa.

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
- **Decisión:** `youtube-player` muestra la miniatura del propio vídeo (`https://i.ytimg.com/vi/<id>/hqdefault.jpg`, o una local si se indica) y un botón; el iframe de `https://www.youtube-nocookie.com/embed/<id>` se crea solo tras el clic, con el id validado y sin YouTube Data API ni librerías.
- **Alternativas descartadas:** MP4 locales, por peso y mantenimiento; iframe directo, porque conecta con YouTube antes de interactuar; miniaturas locales obligatorias, por el mantenimiento de una imagen por vídeo; la IFrame Player API, que carga un script de terceros sin necesidad justificada.
- **Consecuencias:** los errores internos del vídeo no son detectables y el enlace «Ver en YouTube» es la salida; la miniatura es una imagen de `i.ytimg.com` con `loading="lazy"`, así que el navegador se conecta con YouTube antes de reproducir, sin que el visitante pulse: al cargar la página si el vídeo de Inicio queda en pantalla y, en la galería, al acercarse a él; el iframe y el resto del reproductor sí esperan al clic; `youtube-nocookie.com` no garantiza por sí solo el cumplimiento normativo y la revisión de privacidad debe decidir el aviso.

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

## ADR-21 · El hero es una sección verde sin decoración

- **Contexto:** la web es oscura, pero el logotipo es verde y la primera sección debe transmitir esa identidad.
- **Decisión:** Inicio usa fondo `--color-bg-accent` con texto negro, sin botón ni imágenes decorativas.
- **Alternativas descartadas:** fondo oscuro con acento verde, que pierde identidad; fondo raster, por peso y porque no escala; botón amarillo sin borde, por su contraste de 1,2:1 sobre el verde.
- **Consecuencias:** la sección es una excepción visual al tema oscuro (ADR-11); se comprueba el contraste y la ausencia de scroll horizontal a todos los anchos.

## ADR-22 · Los textos con resaltados se trocean en claves, sin HTML en las traducciones

- **Contexto:** Nosotros resalta el nombre, el lugar y «la música y la fiesta» dentro de una frase traducible, y las traducciones no deben llevar HTML.
- **Decisión:** cada frase resaltada se divide en claves por función (`inicio`, `trasNombre`, `lugar`, `trasLugar`, `pasiones`, `cierre`); la plantilla las une con `<strong class="nosotros__destacado">` y pone los espacios.
- **Alternativas descartadas:** `innerHTML` con `<strong>` en el JSON, porque el sanitizador de Angular y la encapsulación de estilos lo hacen frágil; marcadores `**…**` con una función que trocea el texto, por descartarlo el usuario.
- **Consecuencias:** un cambio de redacción de esa frase toca varias claves; las claves no llevan espacios en los extremos y un test compara el párrafo completo en los dos idiomas.

## ADR-23 · Las rejillas con saltos intermedios son modificadores de `l-grid`

- **Contexto:** Servicios necesita 1 columna en móvil, 2 en tablet y 3 en escritorio, y `l-grid--3` salta a tres columnas desde `md`.
- **Decisión:** se añade `l-grid--2-3` en `/src/styles/s05_layouts/_l-grid.scss`, sin tocar `--2` ni `--3`.
- **Alternativas descartadas:** `grid-template-columns` en `servicio.scss`, porque duplica los breakpoints; cambiar `l-grid--3`, porque afectaría a otros usos.
- **Consecuencias:** los breakpoints siguen en un solo sitio y una nueva variante de columnas es un modificador más. El e2e de Servicios comprueba las columnas en cada ancho.

## ADR-24 · Las tarjetas de servicio y las etiquetas de estilo musical no son interactivas

- **Contexto:** las tarjetas y los estilos no tienen acción asociada y la contratación se resuelve en el formulario de Contacto.
- **Decisión:** las tarjetas son `article` sin enlace ni botón y los estilos son un `ul` de píldoras sin hover ni rol de botón.
- **Alternativas descartadas:** tarjetas con botón «Solicitar presupuesto» que preseleccionen el servicio en el formulario, por decisión del responsable del proyecto; píldoras con apariencia de botón, porque inducen a pulsar.
- **Consecuencias:** ni las tarjetas ni los estilos entran en el orden de tabulación; un test unitario y uno e2e lo comprueban.

## ADR-25 · La galería usa una unión discriminada y una ruta opcional para activar las fotos

- **Contexto:** las fotos definitivas no existen todavía y la sección debe estar terminada sin pedir ficheros inexistentes.
- **Decisión:** `ElementoGaleria` es `ImagenGaleria | VideoGaleria`, discriminada por `tipo`; una imagen sin `ruta` se pinta como placeholder no ampliable. El visor solo recibe las imágenes con `ruta` de la colección visible y el índice de apertura se calcula por `id`.
- **Alternativas descartadas:** un único tipo con un campo `origen` nulo, porque no distingue imágenes de vídeos con tipos; calcular el índice sobre toda la colección, porque falla con vídeos y placeholders intercalados.
- **Consecuencias:** activar una foto es añadir su `ruta` en `/src/app/features/galeria/galeria.data.ts`; los tests cubren el contenido mixto.

## ADR-26 · El swipe del visor de imágenes usa pointer events propios

- **Contexto:** la galería pide gestos de deslizamiento en móvil y el visor compartido no los tenía.
- **Decisión:** `visor-imagen` detecta deslizamientos horizontales con pointer events (umbral de 50 px y dominio horizontal) y los traduce a anterior o siguiente circular, sin cambiar su API; el contenedor usa `touch-action: pan-y`.
- **Alternativas descartadas:** una librería de gestos, por no sumar dependencias; limitarse a botones y teclado, por no cumplir lo pedido.
- **Consecuencias:** el comportamiento se prueba en `visor-imagen.spec.ts`; tras un deslizamiento el clic siguiente no cierra el visor.

## ADR-27 · El catálogo de servicios vive en `core/config`

- **Contexto:** Servicios y Contacto necesitan la misma lista y las features no pueden importarse entre sí.
- **Decisión:** `Servicio`, `SERVICIOS` y `ServicioId` están en `/src/app/core/config/servicios.config.ts`; Servicios y Contacto lo importan de `core`.
- **Alternativas descartadas:** duplicar los ids en Contacto, porque hay dos fuentes de verdad; importar desde `features/servicio`, porque viola ADR-05.
- **Consecuencias:** un servicio nuevo se añade en un único fichero y aparece en la sección y en el desplegable del formulario; el tipo de evento incluye siempre «Otros».

## ADR-29 · El mensaje de WhatsApp se genera con las traducciones y la fecha se trata como cadena

- **Contexto:** el mensaje debe salir en el idioma activo sin desfases de fecha por UTC y sin abrir el navegador en las pruebas.
- **Decisión:** `Whatsapp` genera el mensaje con `TranslateService.instant` y claves `contacto.mensaje.*`, convierte `AAAA-MM-DD` a `DD/MM/AAAA` sin `Date`, construye la URL con `encodeURIComponent` y abre la ventana en un método aparte.
- **Alternativas descartadas:** plantillas en TypeScript, porque los textos viven en los JSON; `new Date(fecha)`, por el desfase UTC.
- **Consecuencias:** cambiar el texto del mensaje es tocar los JSON; un teléfono no válido produce `null` y el formulario avisa en vez de abrir nada.

## ADR-30 · Los errores sobre fondos de acento usan un token propio

- **Contexto:** `--color-error` da 2,2:1 sobre el verde y 3,76:1 sobre blanco, por debajo de AA para texto.
- **Decisión:** `--color-error-on-accent` (`#8b0000`, 5,90:1 sobre el verde y 10,01:1 sobre blanco) para texto y bordes de error en la sección verde, con icono y prefijo accesible para no depender solo del color; controles `--on-accent` y `c-button--dark`.
- **Alternativas descartadas:** usar `--color-error` tal cual, por no cumplir AA; texto de error negro sin color, por perder la señal visual.
- **Consecuencias:** cada par nuevo de texto y fondo se comprueba contra [Sistema de diseño](diseno.md).

## ADR-31 · El HTML inicial con el SEO se genera en la compilación

- **Contexto:** los rastreadores de WhatsApp y redes no ejecutan JavaScript, y la web es una sola página con dos idiomas y sin servidor.
- **Decisión:** `/scripts/seo/aplicar.ts` escribe en `dist/web/browser` el bloque SEO, `robots.txt`, `sitemap.xml` y `_headers` según el entorno, a partir de `core/config/seo.config.ts` y de `es.json`. `core/seo/seo.ts` solo mantiene título y descripción al cambiar de idioma.
- **Alternativas descartadas:** metadatos solo desde TypeScript, porque los rastreadores sociales no los ven; `fileReplacements` por entorno, porque obliga a mantener el entorno en dos sitios; SSG, porque añade `@angular/ssr` y adapta ngx-translate sin necesidad inmediata.
- **Consecuencias:** el HTML inicial solo está en castellano y no hay `hreflang`; `npm run seo:comprobar` verifica cada entorno.

## ADR-32 · El entorno por defecto no se indexa

- **Contexto:** hay dos Workers que sirven la web desde un repositorio y olvidar la configuración de uno no debe indexar el entorno de pruebas.
- **Decisión:** `npm run build` genera el entorno de desarrollo (`noindex, nofollow`) y solo `npm run build:prod` genera producción (`index, follow`). `src/index.html` conserva un bloque base con `noindex`.
- **Alternativas descartadas:** una variable `SEO_ENTORNO` en el panel, porque depende de recordarla; `window.location.hostname`, porque no sirve en el HTML inicial; `index` por defecto, porque indexaría las pruebas por error.
- **Consecuencias:** el Worker de producción debe usar `build:prod`; `seo:comprobar` y una verificación tras el primer despliegue lo comprueban.

## ADR-33 · Dos Workers se despliegan desde dos ficheros de Wrangler

- **Contexto:** desarrollo (`dev`) y producción (`main`) comparten repositorio y deben desplegarse de forma independiente; desarrollo ejecuta un Worker de autenticación y producción no debe heredarlo.
- **Decisión:** `wrangler.jsonc` define solo el Worker `web` (desarrollo, con `main`, `ASSETS` y `run_worker_first`) y `wrangler.production.jsonc` define solo `web-production` con assets, sin Worker. Ninguno declara `routes` y ambos cierran `workers.dev` y las previsualizaciones; los dominios se conectan en el panel; la cabecera `X-Robots-Tag` va en `_headers`.
- **Alternativas descartadas:** un solo fichero con `env.production`, porque depende de la herencia de Wrangler; dos proyectos o carpetas, porque duplican código; rutas y dominios declarados en el repositorio, porque un despliegue podría modificar la cuenta; `Disallow: /` en desarrollo, porque impediría leer el `noindex`.
- **Consecuencias:** producción se despliega con `npx wrangler deploy --config wrangler.production.jsonc`; cada configuración se comprueba con `--dry-run` ([despliegue](despliegue.md)); la redirección de `www` y el HTTPS son manuales. El tercer Worker (`web-calendar`, ADR-35) sigue la misma regla con su propio fichero en `workers/calendar/`.

## ADR-34 · Desarrollo se protege con Basic Auth en un Worker, no con Cloudflare Access

- **Contexto:** el entorno de desarrollo es público; Cloudflare Access exige cuenta Zero Trust y puede requerir datos de pago.
- **Decisión:** `workers/auth-dev` exige HTTP Basic Authentication (correo y contraseña de los secretos `DEV_AUTH_USERNAME` y `DEV_AUTH_PASSWORD`) antes de servir cualquier recurso; compara en tiempo constante, responde 401 con `WWW-Authenticate`, 503 si faltan secretos y 403 en `http`, y marca las respuestas como `private, no-store`. Producción no la usa.
- **Alternativas descartadas:** Cloudflare Access, por coste y cuenta; límite de intentos con KV o Durable Objects, por estado y coste; `robots.txt` público y credenciales en el código o en `wrangler.jsonc`.
- **Consecuencias:** sin secretos, desarrollo queda inaccesible; la contraseña debe tener al menos 20 caracteres y rotarse al salir alguien del equipo; la protección se verifica tras el despliegue.

## ADR-35 · La disponibilidad se sirve desde un tercer Worker de solo lectura

- **Contexto:** los responsables gestionan las actuaciones en Google Calendar y la web, estática, debe mostrar su disponibilidad sin exponer datos ni usar servicios de pago.
- **Decisión:** un Worker `web-calendar` (rama `main`, `api.xarangaelbecuadro.com`, su propio `wrangler.jsonc` en `workers/calendar/`) consulta `freeBusy` con una cuenta de servicio y expone solo `GET /disponibilidad?mes=AAAA-MM` con fecha y estado. Las credenciales viven solo en Worker Secrets.
- **Alternativas descartadas:** iframe de Google Calendar, que no permite estados propios, accesibilidad ni privacidad; añadir la API al Worker `web` o `web-production`, que mezclaría la autenticación de desarrollo con una API pública; base de datos o KV, por estado y coste.
- **Consecuencias:** hay tres Workers y un `push` a `main` dispara dos builds; la web ya no es solo estática y ADR-02 y ADR-03 se acotan a los datos de negocio. Se comprueba con los tests del Worker y con `curl` tras desplegar ([calendario](calendario.md)).

## ADR-36 · El estado de cada día se calcula por huecos y los pendientes se marcan con «Mostrar como»

- **Contexto:** `freeBusy` solo da bloques ocupados, sin título ni estado, y una xaranga puede tener varias actuaciones el mismo día.
- **Decisión:** actuación mínima de 30 minutos, margen de 60 minutos por lado, franja de todo el día y corte de madrugada a las 06:00 (un fin posterior deja ocupado el día siguiente entero). Estados `disponible`, `parcial` y `ocupado`. Los pendientes del cliente se marcan «Disponible» (no bloquean) y los de la xaranga «Ocupado».
- **Alternativas descartadas:** un segundo calendario de pendientes, por el secreto y el servicio extra; un estado binario por día, que anuncia libre un día casi lleno; distinguir desplazamientos, porque `freeBusy` no da la localización.
- **Consecuencias:** la convención depende de que los responsables marquen bien los eventos; el comportamiento de `freeBusy` se comprobó con un calendario de pruebas. Se verifica con los tests de `disponibilidad.spec.ts`.

## ADR-37 · La API pública solo se protege con validación y caché, sin límite de peticiones propio

- **Contexto:** el endpoint es público, CORS no es autenticación y no se pueden contratar servicios.
- **Decisión:** validar `mes` y su rango, caché de 5 minutos por mes, `503` genérico no cacheado con memoria de 30 segundos tras un error y ningún parámetro de calendario controlado por el cliente.
- **Alternativas descartadas:** el binding de Rate Limiting y reglas de WAF automatizadas, porque el responsable prefirió no añadirlos; cachear los errores en la caché de 5 minutos, que mantendría el fallo tras recuperarse Google.
- **Consecuencias:** como mucho 13 meses distintos por ventana y centro de datos llegan a Google; una regla de WAF queda como medida manual opcional. Se comprueba con los tests de caché y validación.

## ADR-38 · El calendario es una tarjeta oscura con iconos por estado y `npm start` usa datos de prueba

- **Contexto:** Contacto tiene fondo verde, donde un «disponible» verde no se distinguiría, y `npm start` no debe necesitar credenciales ni la API.
- **Decisión:** calendario propio dentro de `features/contacto/`, en una tarjeta oscura con color, icono y texto por estado y accesibilidad de cuadrícula. En `development`, `fileReplacements` sustituye la configuración (sin URL) y `servicios/disponibilidad.origen.ts` por una versión que carga el mock bajo demanda, de modo que el mock no llega al bundle de producción.
- **Alternativas descartadas:** dibujar sobre el verde, por contraste; un proveedor por entorno en `app.config` o un `import()` del mock desde el servicio, porque dejarían el mock en el bundle de producción; una librería de calendario, por dependencia innecesaria.
- **Consecuencias:** el estado `desconocido` nunca invalida el formulario; la altura del calendario se reserva con alturas medidas que hay que revisar si cambia el calendario. Se comprueba con los tests del componente y los de Playwright.

## ADR-39 · Los vídeos de TikTok se cargan con facade y su portada se pide a TikTok

- **Contexto:** la galería necesita vídeos que solo están en TikTok y debían verse igual que los de YouTube, sin una experiencia distinta por plataforma. TikTok no deja deducir la portada del id.
- **Decisión:** `tiktok-player` repite el patrón de `youtube-player` (ADR-17): botón de reproducir, iframe de `https://www.tiktok.com/player/v1/<id>` creado solo tras el clic, id numérico validado por `idTiktokValido` y enlace «Ver en TikTok». Un vídeo de la galería elige el componente con `plataforma: 'tiktok'` e `idTiktok`. Es vertical (`PROPORCIONES.vertical`) y su ancho máximo es 18 rem, para que en móvil no ocupe toda la pantalla. La portada es la `thumbnail_url` de `https://www.tiktok.com/oembed` (`HttpClient`), solo si es `https` y de un host de TikTok; con el input `miniatura` se puede forzar una local.
- **Alternativas descartadas:** el script `embed.js` y el `blockquote` de TikTok, que cargan un script de terceros al abrir la página; una tarjeta que solo enlaza a TikTok, porque no reproduce en la web; un componente genérico para las dos plataformas, por reescribir uno ya probado; portadas locales, por el mantenimiento de una imagen por vídeo (siguen disponibles por `miniatura`).
- **Consecuencias:** al cargar la galería el navegador consulta a TikTok (oEmbed y miniatura) sin que el visitante pulse, igual que la miniatura de YouTube; el iframe sí espera al clic. La portada depende de que oEmbed admita CORS y de que su URL no caduque: si falla, queda el fondo oscuro con el botón. Los errores internos del vídeo no son detectables y el enlace es la salida. Un enlace corto `vm.tiktok.com` hay que abrirlo para sacar el id. La revisión de privacidad debe cubrir también TikTok.

## ADR-40 · Las imágenes se suben al tamaño en que se ven y se cachean una semana

- **Contexto:** las fotos originales (hasta 2048×1155 y 566 KB, 1,8 MB en total) se mostraban en cajas de 380 a 1200 px y la web tardaba en pintarlas; el logo de 94 KB se veía a 48 px.
- **Decisión:** cada foto se redimensiona (con `sharp`, una vez, fuera del repo) a su tamaño de pantalla con margen para pantallas 2×: Nosotros 1600 px de ancho, servicios 720×900 recortadas a 4:5, galería 1600 px de ancho, logo 128 px, todas `.webp` de calidad ~75. `scripts/seo/generar.ts` añade a `_headers` `Cache-Control: public, max-age=604800, stale-while-revalidate=86400` para `/images/*` y `/fonts/*`. La miniatura del vídeo de Inicio se pide con `loading="eager"` y `fetchpriority="high"` (`prioritaria` de `youtube-player`) y `index.html` hace `preconnect` a `i.ytimg.com`.
- **Alternativas descartadas:** `srcset` y varios anchos por foto o `NgOptimizedImage` (ADR-18), por la complejidad que ahora no compensa; `immutable` y un año de caché, porque los nombres no llevan hash y una foto sustituida quedaría vieja; AVIF, por mantener un solo formato.
- **Consecuencias:** las fotos nuevas deben prepararse a esos tamaños antes de subirlas; las originales siguen en el historial de git. En desarrollo el Worker de autenticación responde con `Cache-Control: private, no-store`, así que allí las imágenes se descargan en cada visita aunque pesen poco: la mejora de la caché se nota en producción.
