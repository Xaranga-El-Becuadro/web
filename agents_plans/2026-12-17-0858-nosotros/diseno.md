---
type: plan
description: Cómo se construye Nosotros: plantilla con app-imagen y visor, claves i18n por fragmentos, grid 55/45 desde lg y estilos con tokens.
sources:
  - resource: analisis.md
---

# Diseño: sección Nosotros

`nosotros` pasa a mostrar título, foto (placeholder hasta tenerla), tres párrafos con tres destacados y una frase final, reutilizando `app-imagen` y `app-visor-imagen`.

## Intención

Dejar la sección terminada y lista para recibir la foto con un cambio de una línea, sin servicios ni modelos nuevos y con el sistema de diseño actual.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md). Anexo visual: [diseño web](diseno/diseno-web.md).
- Convenciones: standalone, `OnPush`, signals, `inject()`, `input()`, BEM `nosotros__*` ([estilos](/agents_wiki/front/estilos.md)), alias `@shared/*`.

## Visión general

### Componente (`nosotros.ts`)

- Constante `FOTO_GRUPO: string | null = null` en el fichero; al llegar la foto pasa a `'/images/nosotros/grupo.webp'`.
- `readonly foto = input<string | null>(FOTO_GRUPO)`.
- `imagenesVisor`: `computed` con `[{ origen, alt }]` si hay foto (alt de `TranslateService.stream('nosotros.imagenAlt')` convertido con `toSignal`) o `[]`.
- `viewChild.required(VisorImagen)` y `ampliar()` que llama a `visor().abrir(0)`.
- Imports: `TranslatePipe`, `Imagen`, `VisorImagen`. Se retira `Placeholder`.
- Proporción de la foto: `PROPORCIONES.grupal` (3/2).

### Plantilla (`nosotros.html`)

```html
<section class="nosotros l-section" aria-labelledby="nosotros-titulo">
  <div class="l-container">
    <h2 id="nosotros-titulo" class="c-title">{{ 'nosotros.titulo' | translate }}</h2>
    <div class="nosotros__contenido">
      <div class="nosotros__foto">
        <app-imagen [origen]="foto()" [alt]="'nosotros.imagenAlt' | translate"
          [proporcion]="proporcion" [ampliable]="!!foto()" (ampliar)="ampliar()" />
      </div>
      <div class="nosotros__texto">
        <p class="nosotros__parrafo">…fragmentos de parrafo1…</p>
        <p class="nosotros__parrafo">{{ 'nosotros.parrafo2' | translate }}</p>
        <p class="nosotros__parrafo">{{ 'nosotros.parrafo3' | translate }}</p>
        <p class="nosotros__frase">{{ 'nosotros.fraseDestacada' | translate }}</p>
      </div>
    </div>
  </div>
  <app-visor-imagen [imagenes]="imagenesVisor()" />
</section>
```

- Párrafo 1: `{{ inicio }} <strong class="nosotros__destacado">{{ 'app.nombre' | translate }}</strong>{{ trasNombre }} <strong class="nosotros__destacado">{{ lugar }}</strong> {{ trasLugar }} <strong class="nosotros__destacado">{{ pasiones }}</strong>{{ cierre }}`, con las claves de `nosotros.parrafo1.*`. Los espacios los pone la plantilla.
- La sección no lleva `l-section--alt` (fondo negro). El `id="nosotros"` lo pone `app.html`, sin cambios.

### Claves i18n (`es.json` y `ca.json`, mismas claves)

| Clave | Castellano | Valenciano |
|---|---|---|
| `nosotros.titulo` | ¿Quiénes somos? | Qui som? |
| `nosotros.parrafo1.inicio` | Somos | Som |
| `nosotros.parrafo1.trasNombre` | , un grupo de jóvenes músicos de | , un grup de músics joves de |
| `nosotros.parrafo1.lugar` | Silla (Valencia) | Silla (València) |
| `nosotros.parrafo1.trasLugar` | que compartimos dos grandes pasiones: | que compartim dos grans passions: |
| `nosotros.parrafo1.pasiones` | la música y la fiesta | la música i la festa |
| `nosotros.parrafo1.cierre` | . | . |
| `nosotros.parrafo2` | Somos más de una decena de amigos que disfrutamos tocando juntos, recorriendo las calles y haciendo que la gente se lo pase tan bien como nosotros. Nuestra amistad, las ganas de pasarlo bien y la energía que ponemos en cada actuación son lo que nos caracteriza. | Som més d'una desena d'amics que disfrutem tocant junts, recorrent els carrers i fent que la gent s'ho passe tan bé com nosaltres. La nostra amistat, les ganes de passar-ho bé i l'energia que posem en cada actuació són el que ens caracteritza. |
| `nosotros.parrafo3` | Nos encanta estar cerca del público, cantar, bailar y convertir cada actuación en una experiencia para recordar. | Ens encanta estar prop del públic, cantar, ballar i convertir cada actuació en una experiència per a recordar. |
| `nosotros.fraseDestacada` | Porque si nosotros nos lo pasamos bien, tú también. | Perquè si nosaltres ens ho passem bé, tu també. |
| `nosotros.imagenAlt` | Fotografía de grupo de los músicos de Xaranga El Becuadro | Fotografia de grup dels músics de Xaranga El Becuadro |

- `app.nombre` se reutiliza para el primer destacado.
- Se retiran `nosotros.texto` y `placeholder.imagen` (y el bloque `placeholder` si queda vacío).

### Estilos (`nosotros.scss`)

- `.nosotros__contenido`: `display: grid`, una columna, `gap: var(--space-6)`. Desde `u.breakpoint('lg')`: `grid-template-columns: 11fr 9fr`, `align-items: center`, `gap: var(--space-8)`.
- `.nosotros__texto`: `max-width: 60ch`; `.nosotros__parrafo` con `margin-block: 0` y separación con `var(--space-4)` (mismos tokens que el resto).
- `.nosotros__destacado`: `color: var(--color-primary)`, `font-weight: 700`.
- `.nosotros__frase`: `color: var(--color-text-accent)`, `font-weight: 700`, `font-size: var(--font-size-h4)`, `margin-top: var(--space-5)`.
- La foto ocupa el ancho de su columna; `imagen` reserva el 3:2. Sin transiciones propias ni sombras.
- Los títulos mantienen `c-title`: el `h2` queda por debajo del `h1` de Inicio por sus tokens (`--font-size-h2` frente a `--font-size-h1`).

## Cambios en datos

- Sin modelos, datos ni servicios. Solo los dos JSON y la constante `FOTO_GRUPO`.

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **Un `<strong class="nosotros__destacado">` por resaltado, con texto troceado en claves por función (`inicio`, `trasNombre`, `lugar`, `trasLugar`, `pasiones`, `cierre`)**: evita HTML y marcadores en las traducciones y deja a cada idioma ordenar la frase. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`foto` es un `input` con la constante `FOTO_GRUPO` por defecto**: la foto real se activa cambiando una línea y los tests pueden pasar una ruta sin tocar el código.
- **Grid propio 11fr/9fr desde `lg` en `nosotros.scss`**: `l-grid` solo tiene columnas iguales; añadir una variante global para un único uso no compensa.
- **Los destacados van en verde y la frase en amarillo con peso 700**: refuerza la jerarquía con los dos acentos corporativos y ambos pasan AA sobre negro.
- **Texto alternativo genérico**: solo describe que es una foto de grupo; no afirma nada sobre su contenido.

## Dudas pendientes

- Texto alternativo definitivo de la foto, cuando exista.

## Descartado

- Marcadores `**…**` y `innerHTML` en las traducciones (ver [especificación](especificacion.md)).
- Variante `l-grid--55-45` global: un solo uso.
- Pasar `foto` como constante sin `input`: impide probar el caso con foto sin editar el código.

## Fuera de alcance

- Lo de la [especificación](especificacion.md).
