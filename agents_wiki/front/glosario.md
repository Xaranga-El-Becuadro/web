---
description: Términos técnicos propios de la web
---

# Glosario

- **Ancla**: identificador `id` de una sección (`inicio`, `nosotros`, `servicios`, `galeria`, `contacto`) al que enlaza la cabecera con `#id`.
- **Basic Auth**: HTTP Basic Authentication; el navegador pide correo y contraseña y los envía en la cabecera `Authorization`. Protege `dev.xarangaelbecuadro.com`.
- **Common**: carpeta `shared/common/` con elementos compartidos que sí conocen la xaranga (cabecera, pie, selector de idioma, botón de WhatsApp).
- **Consulta excepcional**: envío por WhatsApp de una solicitud que no tiene una hora disponible que elegir (sin horas para la duración, más de 24 horas o disponibilidad sin poder comprobar); añade al mensaje la línea «Consulta excepcional» con su motivo.
- **Entorno SEO**: `desarrollo` o `produccion`, definidos en `core/config/seo.config.ts`; el script de compilación escribe en el HTML y en los ficheros de salida lo que corresponde a cada uno.
- **Estado del día**: `disponible`, `parcial` u `ocupado` (los que calcula el Worker de calendario), más `desconocido` y `pasado`, que solo existen en Angular; ante la duda el calendario muestra `desconocido`, nunca `disponible`.
- **Facade de YouTube**: miniatura del vídeo con un botón de reproducir que sustituye al iframe de YouTube hasta que el visitante pulsa, para no cargar el reproductor antes.
- **Feature**: sección de la página con sus propios componentes, modelo y datos en `features/`.
- **Filtro de galería**: selección Todo, Fotografías o Vídeos que limita lo que muestra la galería; al cambiarlo se vuelve a mostrar el primer paso.
- **freeBusy**: consulta de Google Calendar que devuelve solo los bloques ocupados (inicio y fin), sin título ni estado.
- **Marcador SEO**: etiqueta `<meta name="seo-marcador">` de `index.html` que el script de compilación sustituye por el bloque SEO.
- **Mock de disponibilidad**: datos ficticios y deterministas (`disponibilidad.mock.ts` para el mes y `horarios.mock.ts` para las horas) que usa `npm start` en lugar de la API; no entran en el bundle de producción.
- **Paso de «Ver más»**: los 4 elementos que la galería muestra al inicio y que suma cada pulsación de «Ver más».
- **Placeholder**: caja gris que sustituye a una imagen o vídeo que todavía no existe.
- **Proporción**: relación ancho/alto (`16/9`, `3/2`…) que un componente multimedia aplica con `aspect-ratio` para reservar su espacio.
- **Separación**: los 90 minutos (60 de margen y 30 de transporte) que se dejan a cada lado de una actuación; ninguna hora de inicio ni de fin puede quedar más cerca de otra actuación.
- **Solicitud**: los datos validados del formulario de Contacto (`SolicitudContacto`) con los que se construye el mensaje de WhatsApp.
- **Tema**: asunto de la wiki demasiado grande para una página, con carpeta y `TEMA.md`.
- **UI**: carpeta `shared/ui/` con componentes genéricos que no conocen el dominio.
- **web-calendar**: tercer Worker de Cloudflare, de solo lectura, que expone la disponibilidad del calendario en `api.xarangaelbecuadro.com`.
- **Worker Secret**: valor cifrado guardado en Cloudflare y accesible solo al Worker en ejecución (`DEV_AUTH_USERNAME`, `DEV_AUTH_PASSWORD`); no es una variable de compilación.
- **X-Robots-Tag**: cabecera HTTP de `_headers` que indica a los buscadores que no indexen lo servido (todo en desarrollo, `workers.dev` en producción).
