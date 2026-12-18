# Wiki de Xaranga El Becuadro

Web pública de la xaranga musical Xaranga El Becuadro: presenta la agrupación y facilita la contratación de actuaciones. Se dirige a ayuntamientos y comisiones falleras o festeras, particulares, empresas y locales, y músicos y público en general. Es una aplicación Angular de una sola página, en castellano y valenciano, sin backend propio: solo consulta a un Worker de solo lectura la disponibilidad del calendario; la gestión privada está en otro repositorio.

Esta wiki documenta lo que no se deduce del código. Cómo funciona: [Cómo funciona la wiki](wiki.md).

## Dominio

- [Contratación](dominio/contratacion.md) — Proceso de contratación de una actuación mediante formulario y WhatsApp, calendario y horas de inicio orientativos, consulta excepcional y datos que se piden
- [Nosotros](dominio/nosotros.md) — Presentación definitiva de la agrupación: grupo de jóvenes amigos de Silla y mensaje de la sección y foto de grupo
- [Servicios](dominio/servicios.md) — Los cinco servicios que presenta la web, los estilos musicales propuestos y qué queda pendiente de confirmar

## Front

- [Arquitectura de la web](front/arquitectura.md) — Capas core, shared y features, reglas de dependencias, alias de importación y comportamiento de la cabecera
- [Calendario de disponibilidad](front/calendario.md) — Calendario de disponibilidad y horas de inicio de Contacto: Worker de solo lectura sobre Google Calendar, API (disponibilidad y horarios), reglas de separación y algoritmo de horas, privacidad, caché de intervalos y errores, secretos, datos de prueba en desarrollo, componentes Angular, sincronización con el formulario y pruebas
- [Compilar y arrancar](front/compilar-y-arrancar.md) — Comandos para arrancar, compilar por entorno, probar (unitarias, SEO, Workers y e2e), probar los Workers en local y formatear la web
- [Configuración y operación del calendario](front/calendario-configuracion.md) — Guía del calendario: configurar Google Cloud y el calendario, convención «Mostrar como», secretos y despliegue del Worker web-calendar, dominio, cambio de calendario, rotación de credenciales, gestión desde el móvil, comprobaciones con curl (disponibilidad, horas de inicio y caché) y regla opcional de WAF
- [Datos](front/datos.md) — Convenciones de modelos, datos estáticos y configuración, modelo de la solicitud de Contacto y las únicas consultas externas, la disponibilidad del calendario y las horas de inicio
- [Decisiones de la web](front/ADR.md) — Decisiones técnicas no obvias de la web y alternativas descartadas
- [Despliegue en Cloudflare](front/despliegue.md) — Los tres Workers de Cloudflare (web, web-production y web-calendar), sus ficheros de Wrangler, el Worker de autenticación de desarrollo y sus secretos, ramas, comandos, dominios, HTTPS, y guía manual de secretos, rotación y comprobaciones con curl
- [Estilos](front/estilos.md) — Arquitectura SCSS en seis capas, convenciones BEM, tokens de diseño, estilos de la cabecera, de la galería, del calendario de Contacto y de los componentes multimedia
- [Glosario](front/glosario.md) — Términos técnicos propios de la web
- [Internacionalización](front/i18n.md) — Cómo se traduce la web: idiomas, carga de ficheros, persistencia, atributo lang, selector accesible, claves de navegación, inicio, nosotros, servicios, galería, contacto, calendario, multimedia y SEO y traducciones ausentes
- [Search Console](front/search-console.md) — Guía para registrar el dominio en Google Search Console, verificarlo con un TXT en Cloudflare, enviar el sitemap y solicitar la indexación
- [SEO y metadatos](front/seo.md) — Configuración SEO única, metadatos por idioma, Open Graph y Twitter, JSON-LD, robots, sitemap y cabeceras por entorno, imagen social pendiente, límites del doble idioma y cómo se prueba
- [Sistema de diseño](front/diseno.md) — Catálogo del sistema de diseño de la web con paleta y contraste, tipografías, espaciado, formas, movimiento, breakpoints, altura de la cabecera, clases BEM, hero verde de Inicio, secciones Nosotros, Servicios, Galería y Contacto con su formulario de duración y horas de inicio, su calendario de disponibilidad y componentes multimedia
