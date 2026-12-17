---
type: plan
description: Tareas para implementar Nosotros (i18n, componente, estilos, tests unitarios y e2e, falsación y wiki) sin tocar Hero, cabecera ni imágenes del usuario.
sources:
  - resource: diseno/diseno-web.md
---

# Tareas: sección Nosotros

Implementa el [diseño](diseno.md) en `src/app/features/nosotros/`, los dos JSON de i18n y un test e2e.

## Intención

Dejar Nosotros definitiva y lista para recibir la foto con un cambio de una línea, reutilizando `app-imagen` y `app-visor-imagen`, y con pruebas que comprueben de verdad textos, layout y accesibilidad.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md), [diseño web](diseno/diseno-web.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*`, sin commit, push ni merge si no se piden. La wiki se actualiza al final.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npm run test:e2e`; formato con `npx prettier --check` solo en los ficheros tocados.
- No añadir ni tocar `public/images/nosotros/Nosotros.webp`, `logos/` ni los demás ficheros sin seguimiento: son del usuario.
- Consultar Context7 para la documentación de Angular y ngx-translate antes de escribir código.
- Modelos por rol (AGENTS.md): implementar con sonnet; búsqueda con haiku. Máximo 2 intentos por fallo, con diagnóstico previo.

## Tareas

- [✅] **1. Claves i18n de Nosotros**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: añadir las claves de la tabla del [diseño](diseno.md) en los dos idiomas con los textos definitivos; retirar `nosotros.texto` y `placeholder.imagen` (y el bloque `placeholder` si queda vacío) tras comprobar con Grep que nadie más los usa.
  - Verificación: `npm test -- --watch=false` (paridad de claves) pasa.

- [✅] **2. Componente**
  - Archivos: `src/app/features/nosotros/nosotros.ts`, `nosotros.html`.
  - Cambio: `FOTO_GRUPO`, `foto = input(FOTO_GRUPO)`, `imagenesVisor`, `ampliar()`, plantilla según el [diseño](diseno.md); sin `l-section--alt`; imports `Imagen` y `VisorImagen` en lugar de `Placeholder`.
  - Verificación: `npm run build` compila; con `foto` nula no hay `<img>` en la sección.

- [✅] **3. Estilos**
  - Archivos: `src/app/features/nosotros/nosotros.scss`.
  - Cambio: `nosotros__contenido`, `__foto`, `__texto`, `__parrafo`, `__destacado`, `__frase` con tokens y `u.breakpoint('lg')`; sin valores sueltos.
  - Verificación: `npx prettier --check` y `grep` de valores literales de color/espaciado sin resultados.

- [✅] **4. Tests unitarios**
  - Archivos: `src/app/features/nosotros/nosotros.spec.ts`.
  - Casos: creación; un único `h2` con el título en es y ca; el texto completo de cada párrafo (normalizando espacios) igual al definitivo en es y ca, incluido el primero troceado; los tres destacados en `<strong>`; la frase; `app-imagen` presente con `proporcion` 3/2; sin foto, placeholder visible y ningún `img` ni botón de ampliar; con foto (`setInput('foto', …)`) un `img` con `loading="lazy"` y `alt` traducido; al pulsar ampliar el `dialog` del visor se abre con esa imagen y no hay navegación; cambio de idioma sin recargar; sin elementos enfocables sin foto.
  - Verificación: `npm test -- --watch=false` pasa.

- [✅] **5. Test e2e**
  - Archivos: `e2e/nosotros.spec.ts`.
  - Casos (anchos 320, 375, 425, 768, 1024, 1440, 1920): sin scroll horizontal; desde 1024 px foto y texto en la misma fila, la foto más ancha que el texto (≈55/45) y centrados en vertical; bajo 1024 px una columna con el orden título, foto, texto, frase; `/#nosotros` deja el título visible bajo la cabecera; el enlace «Nosotros» del menú lleva a la sección.
  - Verificación: `npm run test:e2e` pasa en Chromium, Firefox y WebKit (o se indica cuál no se ha podido ejecutar).

- [✅] **6. Falsación de los tests**
  - Archivos: ninguno (solo lectura).
  - Cambio: lanzar un subagente `model: sonnet` con el perfil Falsador de `/.claude/skills/k-skill/subagentes.md` aplicado a `nosotros.spec.ts` y `e2e/nosotros.spec.ts`: debe intentar romperlos con mutaciones (quitar un destacado, cambiar un texto, ponerle `l-section--alt`, desordenar las columnas, ampliar el placeholder) y decir cuáles no detectan el fallo. No modifica `falsador.md` ni escribe código. Si hay hallazgos, se corrigen los tests (máximo 2 vueltas).
  - Verificación: el falsador no deja hallazgos críticos ni importantes sin resolver.

- [✅] **7. Verificación final**
  - Archivos: ninguno.
  - Verificación: `npm test -- --watch=false`, `npm run build`, `npx prettier --check` en lo tocado y `git status` sin ficheros ajenos modificados.

- [✅] **8. Revisión visual (manual)**
  - Archivos: ninguno.
  - Verificación: el usuario abre `npm start` y confirma 320, 375, 425, 768, 1024, 1440 y 1920 px, que se leen los destacados y la frase, y que cambia de idioma. No se marca ✅ hasta que responda.

- [✅] **9. Wiki**
  - Archivos: las de la sección Documentación.
  - Verificación: enlaces válidos, `description` de `index.md` igual a la de cada página y sin menciones a planes.

## Decisiones

- **Los tests de layout van en Playwright y no en Vitest**: jsdom no calcula CSS.
- **El falsador revisa los tests con el perfil de `k-skill`, sin tocar `falsador.md`**: no existen skills `/do-test*` y `falsador.md` es del flujo de skills.
- Las del [diseño](diseno.md).

## Documentación

- `/agents_wiki/dominio/nosotros.md`: contenido definitivo (grupo de jóvenes amigos de Silla, más de una decena de músicos, sin edades exactas); foto grupal pendiente. Actualizar su `description` en `index.md`.
- `/agents_wiki/front/i18n.md`: claves `nosotros.*` y fragmentos de `parrafo1`; se retira `placeholder.imagen`.
- `/agents_wiki/front/diseno.md`: apartado de la sección Nosotros (fondo negro, destacados verdes, frase amarilla, 11fr/9fr desde `lg`).
- `/agents_wiki/front/estilos.md`: clases `nosotros__*`.
- `/agents_wiki/front/arquitectura.md`: Nosotros ya no es provisional (foto en placeholder hasta `grupo.webp`).
- `/agents_wiki/front/datos.md`: la foto de Nosotros sigue en `null`.
- `/agents_wiki/front/compilar-y-arrancar.md`: solo si cambian comandos (no se prevé).

### ADR propuestos

```markdown
## ADR-22 · Los textos con resaltados se trocean en claves, sin HTML en las traducciones
**Contexto:** Nosotros resalta el nombre, el lugar y «la música y la fiesta» dentro de una frase traducible, y las traducciones no deben llevar HTML.
**Decisión:** cada frase resaltada se divide en claves por función (`inicio`, `trasNombre`, `lugar`, `trasLugar`, `pasiones`, `cierre`); la plantilla las une con `<strong class="nosotros__destacado">` y pone los espacios.
**Alternativas descartadas:** `innerHTML` con `<strong>` en el JSON, porque el sanitizador de Angular y la encapsulación de estilos lo hacen frágil; marcadores `**…**` con una función que trocea el texto, que el usuario descartó.
**Consecuencias:** un cambio de redacción de esa frase toca varias claves; las claves no llevan espacios en los extremos y un test compara el párrafo completo en los dos idiomas.
```

## Dudas pendientes

- Texto alternativo de la foto: aceptada la propuesta provisional; se revisa con la foto real.
- Cuándo llega `grupo.webp`: entonces `FOTO_GRUPO` pasa a `'/images/nosotros/grupo.webp'` y se verifica la ampliación.

## Descartado

- Servicio, modelo o `*.data.ts` para Nosotros.
- Nuevas variantes globales de `l-grid`.

## Fuera de alcance

- Lo de la [especificación](especificacion.md).
