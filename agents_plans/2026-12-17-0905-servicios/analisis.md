---
type: plan
description: Qué implica la sección Servicios: partir del esqueleto actual, nuevo modelo con imagen y alt, rejilla 1/2/3, imágenes provisionales renombradas y riesgos de contenido pendiente.
sources:
  - resource: especificacion.md
---

# Análisis: sección Servicios

Analiza el estado actual de `features/servicio/`, los datos y recursos implicados y los riesgos de pasar de tres tarjetas provisionales a la sección definitiva.

## Intención

Saber qué se reutiliza, qué hay que crear y qué puede salir mal antes de diseñar, para que la sección quede terminada con contenido y fotos provisionales y se pueda completar después solo editando datos.

## Contexto

- Cadena: [especificación](especificacion.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [arquitectura](/agents_wiki/front/arquitectura.md), [servicios](/agents_wiki/dominio/servicios.md), [datos](/agents_wiki/front/datos.md).
- Plantilla de referencia: la sección Nosotros (`features/nosotros/`, plan `2026-12-17-0858-nosotros`).

## Situación actual

- `servicio.model.ts`: `Servicio { id, claveTitulo, claveDescripcion }`. `servicio.data.ts`: tres elementos `servicio-1..3` con `as const satisfies readonly Servicio[]`.
- `servicio.html`: `section` con `h2.c-title` y `ul.servicio__lista.l-grid.l-grid--3` con un `li` por servicio y `app-tarjeta-servicio`.
- `tarjeta-servicio`: `article` con `h3` y `p`, con borde, radio y fondo de superficie; sin imagen.
- `l-grid--3` (en `src/styles/s05_layouts/_l-grid.scss`) salta a 3 columnas desde `md` (768 px) y no tiene variante de dos columnas intermedia.
- i18n: `servicios.titulo` («Servicios»/«Serveis») y `servicios.items.servicio1..3` provisionales, en ambos JSON.
- `public/images/servicios/`: `despedidas.svg`, `eventosprivados.svg`, `fallas.svg`, `fiestaspatronales.svg`, `m&c.svg`, `semanasanta.svg`. Son un mismo JPEG (118 562 bytes, 1060×706) con extensión `.svg`; `m&c.svg` además lleva `&` en el nombre, que estropea las URLs sin codificar.
- `app-imagen` ya gestiona `origen` nulo/error con placeholder y reserva el espacio con `--proporcion`.
- `servicio.spec.ts` y `tarjeta-servicio.spec.ts` existen con una sola prueba cada uno.

## Datos y entidades implicados

- `Servicio` pasa a `{ id, claveNombre, claveDescripcion, imagen?, claveAlt }`.
- Nueva entidad `EstiloMusical { id, clave }` y datos `ESTILOS_MUSICALES`.
- Seis servicios: Fallas, Fiestas patronales, Moros y Cristianos, Semana Santa, Despedidas, Eventos privados.
- Ocho estilos: Pop, Rock, Reguetón, Música latina, Electrónica, Pasodobles, Música tradicional, Éxitos actuales.
- Recursos: seis imágenes provisionales renombradas a `.jpg`.

## Flujos y casos de uso

- Una persona visita la web, llega a Servicios por el menú (`#servicios`) o haciendo scroll, ve las tarjetas y los estilos, y pasa a Contacto.
- Cambio de idioma: todos los textos de la sección se actualizan sin recargar.
- Mantenimiento: añadir/quitar un servicio o estilo = editar `servicio.data.ts` y los dos JSON; cambiar una foto = editar `imagen`.
- Casos límite: colección de servicios vacía, de estilos vacía, imagen ausente (`undefined`) o rota (error de carga).

## Restricciones

- `features` solo depende de `shared` y `core`; `app-imagen` se importa con `@shared/*`.
- Solo `ChangeDetectionStrategy.OnPush`, signals, `@for`, BEM y tokens. Textos visibles solo vía ngx-translate; sin HTML dentro de las traducciones.
- Sin precios; no se inventan datos reales ni se descargan o generan fotos.
- Los ficheros sin seguimiento del usuario no se borran; solo se renombran las seis imágenes de `servicios/` por decisión expresa.

## Riesgos

- Las fotos provisionales son 3:2 y la tarjeta es 4:5: `object-fit: cover` las recorta; las seis son la misma imagen, así que las tarjetas se ven idénticas hasta que lleguen las definitivas.
- El zoom en hover sobre `app-imagen` puede desbordar su caja si el contenedor no lleva `overflow: hidden`.
- `l-grid` es compartido: el modificador nuevo no debe cambiar `--2` ni `--3`.
- Contenido pendiente de validar (Semana Santa, alt, estilos) puede publicarse tal cual si nadie lo revisa: se deja marcado en las dudas.
- La wiki y el formulario hablan de Bodas, que no está en la sección: riesgo de incoherencia entre secciones.
- Cambiar los `.jpg` por `.webp` definitivos deja ficheros huérfanos en `public/images/servicios/` si no se retiran (decisión del usuario).

## Decisiones

- **Se reutiliza `app-imagen` con `PROPORCIONES.servicio`**: ya resuelve placeholder, lazy y proporción.
- **`claveTitulo` pasa a `claveNombre`**: el prompt habla de «nombre del servicio».
- **`imagen` opcional y `claveAlt` obligatoria**: una foto puede faltar; el alt siempre existe.
- **Modificador de rejilla nuevo en `l-grid`**: los breakpoints ya viven ahí.

## Dudas pendientes

- Estilos musicales reales.
- Texto de Semana Santa y alt provisionales.
- Qué hacer con los `.jpg` provisionales cuando lleguen los `.webp`.

## Discrepancias

- Ver la sección Discrepancias de la [especificación](especificacion.md) (Bodas, Fiestas populares y rutas `.webp`).

## Descartado

- Cambiar `l-grid--3` en lugar de añadir un modificador: afectaría a quien ya lo use.
- Crear un componente compartido para las etiquetas de estilo: solo se usan aquí.

## Fuera de alcance

- Lo indicado en la [especificación](especificacion.md).
