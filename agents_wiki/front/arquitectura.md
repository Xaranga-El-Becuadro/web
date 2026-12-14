---
description: Capas core, shared y features, reglas de dependencias entre ellas y alias de importación
---

# Arquitectura de la web

- Aplicación Angular de una sola página en la raíz del repositorio, con componentes standalone y `OnPush`. Sin router, sin SSR y sin backend.
- `src/app/app.html` compone cabecera, las seis secciones dentro de `<main>`, pie y botón de WhatsApp. Cada sección tiene un `id` que es su ancla.

## Capas

- `core/`: configuración y servicios sin interfaz (`config/`, `idioma/`).
- `shared/ui/`: componentes genéricos que desconocen el dominio de la xaranga (`placeholder`, `reproductor-video`, `visor-imagen`).
- `shared/common/`: elementos comunes específicos de esta web (`cabecera`, `pie-pagina`, `selector-idioma`, `boton-whatsapp`).
- `features/`: una carpeta por sección (`inicio`, `nosotros`, `servicio`, `galeria`, `patrocinador`, `contacto`) con sus propios componentes, modelos, datos y servicios.

## Reglas de dependencias

- `app` importa `features`, `shared` y `core`.
- `features` importa `shared` y `core`, y sus propios elementos internos. Nunca otra feature.
- `shared/common` importa `shared/ui` y `core`; `shared/ui` solo importa otros elementos de `shared/ui`.
- `shared` no importa `features`; `core` no importa `shared` ni `features`.
- No hay dependencias circulares.

## Alias de importación

- `@core/*`, `@shared/*` y `@features/*`, definidos en `/tsconfig.json`.
- Entre archivos cercanos de una misma funcionalidad se usan rutas relativas.

## Convenciones de código

- Nombres de archivo en kebab-case sin sufijo `.component`; nombres de dominio en castellano.
- Estado con signals, `inject()`, `input()`/`output()`, y control de flujo `@if`/`@for`/`@switch`.
- Formularios con Reactive Forms.
- Cada componente tiene cuatro archivos: `.ts`, `.html`, `.scss` y `.spec.ts`.
- Por qué se eligió cada cosa: [decisiones de la web](/agents_wiki/front/ADR.md).
