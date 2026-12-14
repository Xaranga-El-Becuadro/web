---
description: Convenciones de modelos, datos estáticos y configuración sin backend
---

# Datos

- La web no tiene backend ni base de datos. Los datos son archivos TypeScript tipados dentro de cada feature.
- `*.model.ts`: interfaces y tipos. `*.data.ts`: datos reales y estáticos. `*.mock.ts`: datos ficticios solo para pruebas. `*.config.ts`: configuración de la aplicación. `*.spec.ts`: pruebas.
- Los datos usan `readonly`, `as const` y `satisfies` contra su modelo.
- Los textos traducibles no van en los datos sino en `/public/i18n/`; los datos guardan la clave.
- No hay carpeta `api/`, ni carpeta global de mocks, ni repositorios ni servicios HTTP de negocio.

## Multimedia

- Las fotos y miniaturas son archivos locales en `/public/images/`; los vídeos no se almacenan: se guardan como id de YouTube de 11 caracteres, que valida `idYoutubeValido` en `/src/app/shared/ui/multimedia.model.ts`. Un dato `null` hace que el componente muestre su placeholder.
- El visor de imágenes recibe una colección de `ImagenVisor` (`origen` y `alt`), definida en ese mismo fichero.

## Configuración

- `/src/app/core/config/contacto.config.ts`: teléfono de WhatsApp y correo.
- `/src/app/core/config/redes-sociales.config.ts`: enlaces a redes sociales.
- Ambos están vacíos hasta disponer de los datos reales. Con el teléfono vacío el botón de WhatsApp se muestra deshabilitado.

## Qué no inventar

- Patrocinadores, actuaciones, teléfonos, estadísticas, dominio definitivo ni información corporativa que no haya dado el usuario.
- `public/sitemap.xml` y `public/robots.txt` no llevan dominio hasta conocerlo.
