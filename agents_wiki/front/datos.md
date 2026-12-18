---
description: Convenciones de modelos, datos estáticos y configuración, modelo de la solicitud de Contacto y las únicas consultas externas, la disponibilidad del calendario y las horas de inicio
---

# Datos

- La web no tiene base de datos ni backend propio para sus contenidos: los datos son archivos TypeScript tipados dentro de cada feature. Las únicas consultas externas son la disponibilidad del calendario y las horas de inicio, que sirve un Worker de solo lectura (ADR-35 de [ADR.md](ADR.md); ver [calendario de disponibilidad](calendario.md)).
- `*.model.ts`: interfaces y tipos. `*.data.ts`: datos reales y estáticos. `*.mock.ts`: datos ficticios solo para pruebas y para `npm start` (el de disponibilidad no entra en el bundle de producción). `*.config.ts`: configuración de la aplicación. `*.spec.ts`: pruebas.
- Los datos usan `readonly`, `as const` y `satisfies` contra su modelo.
- Los textos traducibles no van en los datos sino en `/public/i18n/`; los datos guardan la clave.
- No hay carpeta `api/`, ni carpeta global de mocks, ni repositorios. Los únicos servicios HTTP de negocio son `features/contacto/servicios/disponibilidad.ts` y `features/contacto/servicios/horarios.ts`.

## Multimedia

- Las fotos son archivos locales en `/public/images/`, ya redimensionadas al tamaño en que se ven (ADR-40 de [ADR.md](ADR.md)): Nosotros 1600 px de ancho (16:9), servicios 720×900 (4:5, recortadas), galería 1600 px de ancho, logo 128 px; todas `.webp` de calidad ~75 y menos de ~200 KB. Los vídeos no se almacenan: se guardan como id de YouTube de 11 caracteres, que valida `idYoutubeValido` en `/src/app/shared/ui/multimedia.model.ts`; en `galeria.data.ts`, `idYoutube` de un vídeo es ese id. La miniatura de un vídeo no se guarda: `youtube-player` la pide a YouTube a partir del id.
- `galeria.model.ts` define `ElementoGaleria` como unión discriminada por `tipo` (`ImagenGaleria` con `ruta` opcional y `claveAlt`, `VideoGaleria` con `idYoutube` opcional y `claveTitulo`); `galeria.data.ts` exporta `ELEMENTOS_GALERIA` con cuatro fotos sin `ruta` y cuatro vídeos alternados (dos con `idYoutube` real, `video-cullera-2` y `video-bella-mix`, y dos de TikTok (`plataforma: 'tiktok'`, `idTiktok`; `video-tiktok-01` y `video-tiktok-02`, los dos reales y con `miniatura` local en `images/galeria/miniaturas/`; decisión en ADR-39 de [ADR.md](ADR.md))), y el orden del array es el de la web. Activar una foto es añadir su `ruta` (`images/galeria/actuacion-0N.webp`) y un vídeo, su `idYoutube`. Decisión en ADR-25 de [ADR.md](ADR.md).
- `core/config/servicios.config.ts` exporta `Servicio`, `SERVICIOS` (con `claveNombre`, `claveDescripcion`, `claveAlt` e `imagen` opcional) y `ServicioId`; `servicio.data.ts` solo exporta `ESTILOS_MUSICALES`. Un servicio sin `imagen` muestra el placeholder; las cinco fotos son `.webp` en `/public/images/servicios/` y se sustituyen cambiando solo `imagen`.
- Un dato `null` hace que el componente muestre su placeholder. Hoy lo hacen las cuatro fotos de la galería (sin `ruta`) y ningún vídeo.
- El visor de imágenes recibe una colección de `ImagenVisor` (`origen` y `alt`), definida en ese mismo fichero.

## Contacto

- `contacto.model.ts` define `SolicitudContacto` (`nombre`, `tipoEvento`, `fecha` como `AAAA-MM-DD`, `localidad`, `hora` como `HH:mm` o vacía solo en una consulta excepcional, `duracionMin` en minutos o `0` si no se pudo indicar, `observaciones` y `consulta`), `ConsultaExcepcional` (`sin-horas`, `sin-comprobar` o `mas-24h`; `consulta` es `null` en un envío normal), `TipoEventoId` (id de servicio u `otros`), `FormularioContacto` (con `duracionHoras`, `duracionMinutos` y `hora` en lugar de una duración cerrada) y `GrupoHoras`. No existe `DuracionId`.
- `contacto.data.ts` exporta `TIPOS_EVENTO` (derivado de `SERVICIOS` más «Otros», sin duplicar la lista), `LIMITES`, `OPCIONES_MINUTOS`, `FRANJAS` y `ORDEN_CAMPOS`. La fecha se trata como cadena para evitar desfases UTC (ADR-29 de [ADR.md](ADR.md)). `contacto.utilidades.ts` reúne las funciones puras de la solicitud (`finDeActuacion`, `agruparHoras`, `formatearDuracion`, `sinInicioHoy`) y `contacto.validadores.ts` los validadores, incluidos `duracionValida` y `horaDisponible`.
- `disponibilidad.model.ts` define `EstadoDisponibilidad`, `EstadoDia`, `DisponibilidadMes`, `EstadoMes`, `RespuestaHorarios`, `ConfigDisponibilidad` y los tipos de los mocks; los servicios y los mocks están en `servicios/`. Los estados que pinta el calendario son los tres de la API más `desconocido` y `pasado`.

## Configuración

- `/src/app/core/config/contacto.config.ts`: teléfono de WhatsApp y correo, y el token `TELEFONO_WHATSAPP` que lee el formulario.
- `/src/app/core/config/redes-sociales.config.ts`: enlaces a redes sociales. Instagram y TikTok tienen URL (el perfil `xarangaelbecuadro` en ambas); Facebook y YouTube siguen vacías.
- `/src/app/core/config/disponibilidad.config.ts`: URL de la API de disponibilidad (`url`) y de horas (`urlHorarios`) y meses futuros consultables (`mesesFuturos`, 12). En `development` se sustituye por `disponibilidad.config.desarrollo.ts`, sin URLs, y los servicios usan datos de prueba ([calendario de disponibilidad](calendario.md)).
- `/src/app/core/config/disponibilidad.reglas.ts`: `REGLAS_CLIENTE`, la copia mínima (paso, duración mínima y máxima y antelación) de las reglas que manda el Worker; un test del Worker falla si difieren (ADR-43 de [ADR.md](ADR.md)).
- Los datos que faltan están vacíos hasta disponer de los reales. Con el teléfono vacío el botón de WhatsApp se muestra deshabilitado y el formulario de Contacto avisa en vez de abrir WhatsApp.

## Qué no inventar

- Patrocinadores, actuaciones, teléfonos, estadísticas, dominio definitivo ni información corporativa que no haya dado el usuario.
- `public/sitemap.xml` y `public/robots.txt` no llevan dominio hasta conocerlo.
