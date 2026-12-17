---
type: plan
description: Cómo se construye Servicios: modelo y datos con imagen y alt, tarjeta con app-imagen 4:5 y zoom, rejilla l-grid--2-3, apartado de estilos como píldoras y claves i18n.
sources:
  - resource: analisis.md
---

# Diseño: sección Servicios

`servicio` pasa a mostrar un título, una rejilla de tarjetas con foto generada desde datos y un apartado de estilos musicales, reutilizando `app-imagen` y el sistema de diseño.

## Intención

Dejar la sección terminada y editable solo con datos y JSON: añadir o quitar servicios y estilos, y cambiar fotos, sin tocar plantillas ni estilos.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md). Anexo visual: [diseño web](diseno/diseno-web.md).
- Convenciones: standalone, `OnPush`, `input()`, `@for`, BEM `servicio__*`/`tarjeta-servicio__*` ([estilos](/agents_wiki/front/estilos.md)), alias `@shared/*`, tokens de [diseño](/agents_wiki/front/diseno.md).

## Visión general

### Recursos (`public/images/servicios/`)

Renombrar con `mv` (sin seguimiento en git; no se borra ni cambia contenido):

| Antes | Después |
|---|---|
| `fallas.svg` | `fallas.jpg` |
| `fiestaspatronales.svg` | `fiestas-patronales.jpg` |
| `m&c.svg` | `moros-cristianos.jpg` |
| `semanasanta.svg` | `semana-santa.jpg` |
| `despedidas.svg` | `despedidas.jpg` |
| `eventosprivados.svg` | `eventos-privados.jpg` |

### Modelo (`servicio.model.ts`)

```ts
export interface Servicio {
  readonly id: string;
  readonly claveNombre: string;
  readonly claveDescripcion: string;
  readonly claveAlt: string;
  readonly imagen?: string;
}

export interface EstiloMusical {
  readonly id: string;
  readonly clave: string;
}
```

### Datos (`servicio.data.ts`)

- `SERVICIOS = [...] as const satisfies readonly Servicio[]` con los ids `fallas`, `fiestas-patronales`, `moros-cristianos`, `semana-santa`, `despedidas`, `eventos-privados`; `imagen: '/images/servicios/<id>.jpg'`; claves `servicios.items.<claveCamel>.nombre|descripcion|alt` (`fallas`, `fiestasPatronales`, `morosCristianos`, `semanaSanta`, `despedidas`, `eventosPrivados`).
- `ESTILOS_MUSICALES = [...] as const satisfies readonly EstiloMusical[]` con `pop`, `rock`, `reggaeton`, `latina`, `electronica`, `pasodobles`, `tradicional`, `exitos`; clave `servicios.estilos.items.<id>`.
- Comentario breve: estilos y textos de Semana Santa pendientes de validar; las fotos definitivas (`.webp`) se cambian aquí.

### `tarjeta-servicio`

- `servicio = input.required<Servicio>()`. Imports: `TranslatePipe`, `Imagen` (`@shared/ui/componentes/imagen/imagen`), `PROPORCIONES`.
- `protected readonly proporcion = PROPORCIONES.servicio`; `app-imagen` con `[origen]="servicio().imagen ?? null"`, `[alt]="servicio().claveAlt | translate"`, `[proporcion]="proporcion"`; no `ampliable`.

```html
<article class="tarjeta-servicio">
  <div class="tarjeta-servicio__imagen">
    <app-imagen [origen]="servicio().imagen ?? null" [alt]="servicio().claveAlt | translate"
      [proporcion]="proporcion" />
  </div>
  <h3 class="tarjeta-servicio__nombre">{{ servicio().claveNombre | translate }}</h3>
  <p class="tarjeta-servicio__descripcion">{{ servicio().claveDescripcion | translate }}</p>
</article>
```

### `servicio`

```html
<section class="servicio l-section" aria-labelledby="servicios-titulo">
  <div class="l-container">
    <h2 id="servicios-titulo" class="c-title">{{ 'servicios.titulo' | translate }}</h2>
    @if (servicios.length) {
      <ul class="servicio__lista l-grid l-grid--2-3">
        @for (servicio of servicios; track servicio.id) {
          <li><app-tarjeta-servicio [servicio]="servicio" /></li>
        }
      </ul>
    }
    @if (estilos.length) {
      <h3 id="estilos-titulo" class="servicio__estilos-titulo c-title">{{ 'servicios.estilos.titulo' | translate }}</h3>
      <ul class="servicio__estilos" aria-labelledby="estilos-titulo">
        @for (estilo of estilos; track estilo.id) {
          <li class="servicio__estilo">{{ estilo.clave | translate }}</li>
        }
      </ul>
    }
  </div>
</section>
```

- `servicio.ts`: añade `protected readonly estilos = ESTILOS_MUSICALES`. El `id="servicios"` lo pone `app.html`, sin cambios; `servicios-titulo` y `estilos-titulo` no se repiten en la página.

### Estilos

- `_l-grid.scss`: nuevo `&--2-3` (1 columna; `md`: `repeat(2, 1fr)`; `lg`: `repeat(3, 1fr)`), sin tocar `--2` ni `--3`.
- `servicio.scss`: `servicio__lista` (reset de lista, `margin-top: var(--space-6)`, `gap` mayor con `--space-6` si hace falta), `servicio__estilos-titulo` (`margin-top: var(--space-8)`, tamaño `--font-size-h3`), `servicio__estilos` (`display: flex; flex-wrap: wrap; gap: var(--space-3)`, sin viñetas), `servicio__estilo` (píldora: `border: 2px solid var(--color-primary)`, `border-radius: var(--radius-full)`, `padding: var(--space-2) var(--space-4)`, texto `--color-text-primary`; `:nth-child(even)` con borde `--color-secondary`; sin `cursor`, sin `:hover`).
- `tarjeta-servicio.scss`: sin borde, fondo ni sombra. `__imagen`: `overflow: hidden; border-radius: var(--radius-md)`; dentro `app-imagen` con `transition: transform var(--duration-normal) var(--ease-standard)`; `@media (hover: hover)` y `.tarjeta-servicio:hover` → `transform: scale(1.05)`; `@media (prefers-reduced-motion: reduce)` → `transition: none; transform: none`. `__nombre`: `font-family: var(--font-family-heading)`, `text-transform: uppercase`, `margin-block: var(--space-4) var(--space-2)`, con filete amarillo (`border-top: 3px solid var(--color-secondary); padding-top: var(--space-2); width: fit-content`). `__descripcion`: `color: var(--color-text-secondary)`, `margin: 0`.
- Sin valores de color o espaciado sueltos.

### Claves i18n (`es.json` y `ca.json`, mismas claves)

Bloque `servicios` completo (se retiran `items.servicio1..3` y la clave `titulo` se reescribe):

| Clave | Castellano | Valenciano |
|---|---|---|
| `titulo` | ¿Qué hacemos? | Què fem? |
| `items.fallas.nombre` | Fallas | Falles |
| `items.fallas.descripcion` | Despertàs, pasacalles y actos falleros. La mejor forma de disfrutar de las Fallas es con música en directo. | Despertàs, passacarrers i actes fallers. La millor manera de gaudir de les Falles és amb música en directe. |
| `items.fallas.alt` | Actuación de Xaranga El Becuadro en Fallas | Actuació de Xaranga El Becuadro a les Falles |
| `items.fiestasPatronales.nombre` | Fiestas patronales | Festes patronals |
| `items.fiestasPatronales.descripcion` | Recorremos las calles de pueblos y ciudades llevando la fiesta allá donde vamos. | Recorrem els carrers de pobles i ciutats portant la festa allà on anem. |
| `items.fiestasPatronales.alt` | Actuación de Xaranga El Becuadro en unas fiestas patronales | Actuació de Xaranga El Becuadro en unes festes patronals |
| `items.morosCristianos.nombre` | Moros y Cristianos | Moros i Cristians |
| `items.morosCristianos.descripcion` | Acompañamos a las comparsas y filàs durante sus celebraciones y actos festivos. | Acompanyem les comparses i filaes durant les seues celebracions i actes festius. |
| `items.morosCristianos.alt` | Actuación de Xaranga El Becuadro en Moros y Cristianos | Actuació de Xaranga El Becuadro en Moros i Cristians |
| `items.semanaSanta.nombre` | Semana Santa | Setmana Santa |
| `items.semanaSanta.descripcion` | Acompañamos procesiones y actos de Semana Santa con música cuidada y el respeto que merecen. | Acompanyem processons i actes de Setmana Santa amb música acurada i el respecte que mereixen. |
| `items.semanaSanta.alt` | Actuación de Xaranga El Becuadro en Semana Santa | Actuació de Xaranga El Becuadro en Setmana Santa |
| `items.despedidas.nombre` | Despedidas | Despedides |
| `items.despedidas.descripcion` | Ponemos ritmo a vuestra despedida para que disfrutéis de un día inolvidable entre amigos. | Posem ritme a la vostra despedida perquè gaudiu d'un dia inoblidable entre amics. |
| `items.despedidas.alt` | Actuación de Xaranga El Becuadro en una despedida | Actuació de Xaranga El Becuadro en una despedida |
| `items.eventosPrivados.nombre` | Eventos privados | Esdeveniments privats |
| `items.eventosPrivados.descripcion` | Cumpleaños, celebraciones, eventos de empresa y cualquier ocasión que merezca una buena fiesta. | Aniversaris, celebracions, esdeveniments d'empresa i qualsevol ocasió que meresca una bona festa. |
| `items.eventosPrivados.alt` | Actuación de Xaranga El Becuadro en un evento privado | Actuació de Xaranga El Becuadro en un esdeveniment privat |
| `estilos.titulo` | ¿Qué tocamos? | Què toquem? |
| `estilos.items.pop` | Pop | Pop |
| `estilos.items.rock` | Rock | Rock |
| `estilos.items.reggaeton` | Reguetón | Reguetó |
| `estilos.items.latina` | Música latina | Música llatina |
| `estilos.items.electronica` | Electrónica | Electrònica |
| `estilos.items.pasodobles` | Pasodobles | Pasdobles |
| `estilos.items.tradicional` | Música tradicional | Música tradicional |
| `estilos.items.exitos` | Éxitos actuales | Èxits actuals |

Los alt son provisionales mientras las seis fotos sean la misma imagen genérica.

## Cambios en datos

- `servicio.model.ts`, `servicio.data.ts` y los dos JSON de i18n (arriba).
- Seis ficheros renombrados en `public/images/servicios/`.
- Ningún dato ni plantilla cambia al sustituir una foto: solo `imagen` en `servicio.data.ts`.

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **Estilos con `ul`/`li` y `aria-labelledby`**: son una lista de información, no controles. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Modificador `l-grid--2-3` en lugar de CSS propio**: los breakpoints viven en `l-grid` y se reutilizan. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Colección vacía: no se pinta la lista; el título se mantiene**: evita una sección rota sin romper el ancla.
- **`imagen` opcional y `?? null` en la tarjeta**: `app-imagen` ya sabe pintar el placeholder.
- **El zoom se aplica a `app-imagen` y su contenedor recorta con `overflow: hidden`**: no se modifica el componente compartido.
- **Alt como clave propia por servicio**: se podrá cambiar al llegar la foto real sin tocar plantillas.
- **Servicios con claves camelCase y ids kebab-case**: las claves JSON son camelCase y los ids coinciden con el nombre del fichero de imagen.

## Dudas pendientes

- Estilos musicales reales, textos de Semana Santa y alt provisionales.

## Discrepancias

- Ver [especificación](especificacion.md): Bodas, Fiestas populares frente a patronales y `.webp` frente a `.jpg` provisionales.

## Descartado

- Pasar `ampliable` a las tarjetas y usar el visor: no hay acción asociada.
- Un componente nuevo para la etiqueta de estilo: se usa en un solo sitio.
- Modificar `app-imagen` para añadir el zoom: es un componente compartido.
- `grid-template-columns` propio en `servicio.scss`: duplica breakpoints.

## Fuera de alcance

- Lo indicado en la [especificación](especificacion.md).
