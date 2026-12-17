# Wiki de Xaranga El Becuadro

Web pública de la xaranga musical Xaranga El Becuadro: presenta la agrupación y facilita la contratación de actuaciones. Se dirige a ayuntamientos y comisiones falleras o festeras, particulares, empresas y locales, y músicos y público en general. Es una aplicación Angular de una sola página, en castellano y valenciano, sin backend; la gestión privada está en otro repositorio.

Esta wiki documenta lo que no se deduce del código. Cómo funciona: [Cómo funciona la wiki](wiki.md).

## Dominio

- [Contratación](dominio/contratacion.md) — Proceso de contratación de una actuación mediante formulario y WhatsApp, y datos que se piden
- [Nosotros](dominio/nosotros.md) — Presentación definitiva de la agrupación: grupo de jóvenes amigos de Silla y mensaje de la sección y foto de grupo
- [Servicios](dominio/servicios.md) — Los seis servicios que presenta la web, los estilos musicales propuestos y qué queda pendiente de confirmar

## Front

- [Arquitectura de la web](front/arquitectura.md) — Capas core, shared y features, reglas de dependencias, alias de importación y comportamiento de la cabecera
- [Compilar y arrancar](front/compilar-y-arrancar.md) — Comandos para arrancar, compilar por entorno, probar (unitarias, SEO, Worker y e2e), probar el Worker en local y formatear la web
- [Datos](front/datos.md) — Convenciones de modelos, datos estáticos y configuración sin backend
- [Decisiones de la web](front/ADR.md) — Decisiones técnicas no obvias de la web y alternativas descartadas
- [Despliegue en Cloudflare](front/despliegue.md) — Los dos Workers de Cloudflare, sus dos ficheros de Wrangler, el Worker de autenticación de desarrollo y sus secretos, ramas, comandos, dominios, HTTPS, y guía manual de secretos, rotación y comprobaciones con curl
- [Estilos](front/estilos.md) — Arquitectura SCSS en seis capas, convenciones BEM, tokens de diseño, estilos de la cabecera, de la galería y de los componentes multimedia
- [Glosario](front/glosario.md) — Términos técnicos propios de la web
- [Internacionalización](front/i18n.md) — Cómo se traduce la web: idiomas, carga de ficheros, persistencia, atributo lang, selector accesible, claves de navegación, inicio, nosotros, servicios, galería, contacto, multimedia y SEO y traducciones ausentes
- [Search Console](front/search-console.md) — Guía para registrar el dominio en Google Search Console, verificarlo con un TXT en Cloudflare, enviar el sitemap y solicitar la indexación
- [SEO y metadatos](front/seo.md) — Configuración SEO única, metadatos por idioma, Open Graph y Twitter, JSON-LD, robots, sitemap y cabeceras por entorno, imagen social pendiente, límites del doble idioma y cómo se prueba
- [Sistema de diseño](front/diseno.md) — Catálogo del sistema de diseño de la web con paleta y contraste, tipografías, espaciado, formas, movimiento, breakpoints, altura de la cabecera, clases BEM, hero verde de Inicio, secciones Nosotros, Servicios, Galería y Contacto y componentes multimedia
