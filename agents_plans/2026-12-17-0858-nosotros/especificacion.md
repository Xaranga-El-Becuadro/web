---
type: plan
description: Sección Nosotros definitiva (¿Quiénes somos?) con foto grupal 3:2 en placeholder hasta tenerla, texto bilingüe con resaltados, dos columnas desde lg y una en móvil.
sources:
  - resource: /agents_wiki/front/diseno.md
  - resource: /agents_wiki/front/arquitectura.md
  - resource: /agents_wiki/dominio/nosotros.md
---

# Especificación: sección Nosotros

Sustituir el contenido provisional de la sección Nosotros, entre Inicio y Servicios, por la presentación definitiva de Xaranga El Becuadro: una foto grupal y un texto breve que transmiten juventud, amistad, cercanía, diversión y pasión por la música.

## Intención

La sección actual es un esqueleto: un texto de relleno y un placeholder fijo. La web necesita presentar a la agrupación con sus palabras (grupo de amigos jóvenes de Silla que tocan y disfrutan de la fiesta) para que quien visita entienda quién es antes de contratar. La foto grupal todavía no existe: la sección debe quedar terminada ahora y activarse con la foto real después, sin tocar su estructura.

## Contexto

- Componente existente: `src/app/features/nosotros/` (`nosotros.ts`, `.html`, `.scss`, `.spec.ts`). Hoy usa `app-placeholder` directo y las claves `nosotros.texto` y `placeholder.imagen`.
- Reutilizables: `app-imagen` (con `origen` nulo pinta el placeholder, reserva la proporción y no hace peticiones), `app-visor-imagen`, `c-title`, `l-section`, `l-container`, tokens de [diseño](/agents_wiki/front/diseno.md). Reglas de capas en [arquitectura](/agents_wiki/front/arquitectura.md).
- Sin datos definitivos en [dominio/nosotros.md](/agents_wiki/dominio/nosotros.md): no se inventan fechas, actuaciones ni cifras exactas.
- En `public/images/nosotros/` hay un `Nosotros.webp` del usuario (919×748, 1,23:1, sin seguimiento en git) que **no** es la foto de este plan: el usuario indica que las imágenes actuales no sirven y las sustituirá más adelante, porque ahora le interesa tener la web terminada.
- La cabecera ya enlaza `#nosotros`, detecta la sección activa y deja `scroll-padding-top` para la cabecera fija.
- No existen skills `/do-test*`. Hay pruebas unitarias con Vitest y e2e con Playwright (`e2e/cabecera.spec.ts`).

## Quién lo usa

Ayuntamientos, comisiones falleras y festeras, particulares y empresas que valoran contratar la xaranga, en castellano o valenciano, sobre todo desde móvil.

## Requisitos

- `h2` con «¿Quiénes somos?» / «Qui som?».
- Tres párrafos y una frase destacada, con los textos definitivos de este plan (ver el [diseño](diseno.md)).
- Escritorio (desde `lg`): foto a la izquierda (≈55 %) y texto a la derecha (≈45 %), centrados en vertical. Móvil: una columna con título, foto, texto y frase.
- Fondo negro. Destacados del texto en verde corporativo; la frase final en amarillo y más peso.
- Foto grupal 3:2 (`grupo.webp`, 1800×1200 recomendado), carga diferida, `object-fit`, alt traducible y ampliable con el visor cuando exista. Mientras no exista: placeholder 3:2, sin petición a ficheros inexistentes, no ampliable.
- Textos en `es.json` y `ca.json` con las mismas claves; el cambio de idioma funciona sin recargar.
- Sin HTML dentro de las traducciones.
- Sin salpicaduras ni animaciones. Compatible con `prefers-reduced-motion`.
- Mobile First, sin scroll horizontal de 320 a 1920 px.

## Criterios de aceptación

- [ ] La sección respeta la identidad visual de la web.
- [ ] Se muestran los textos proporcionados, en castellano y valenciano.
- [ ] Desde `lg` hay dos columnas y bajo `lg` una, en el orden indicado.
- [ ] Sin foto se ve el placeholder 3:2 y no se pide ningún fichero.
- [ ] La foto se activa cambiando una sola constante y se puede ampliar con el visor.
- [ ] `#nosotros` sigue funcionando: el título no queda tapado por la cabecera.
- [ ] No hay scroll horizontal a 320, 375, 425, 768, 1024, 1440 y 1920 px.
- [ ] Los colores salen de tokens y cumplen AA.
- [ ] Los tests unitarios y e2e pasan y `npm run build` compila.

## Decisiones

- **Proyecto nuevo `2026-12-17-0858-nosotros`**: es una funcionalidad distinta del hero.
- **Placeholder hasta tener `grupo.webp`; `Nosotros.webp` no se usa ni se toca**: el usuario dice que las imágenes actuales no sirven y las cambiará después; además es de otra proporción y se pide 3:2.
- **Resaltados con claves sueltas, sin HTML ni marcadores en las traducciones**: el usuario descartó los marcadores `**…**`; se trocea cada frase resaltada en claves.
- **Fondo negro (`l-section` sin `--alt`)**: lo pide el usuario.
- **Dos columnas desde `lg` (1024 px)**: a 768 px el 45 % queda demasiado estrecho para leer.
- **La frase destacada va en la columna del texto, tras el tercer párrafo**.
- **Se retiran `nosotros.texto` y `placeholder.imagen`**: solo las usaba esta sección.
- **Pruebas unitarias + un e2e de Playwright, con revisión de un falsador**.

## Dudas pendientes

- Texto alternativo de la foto (`nosotros.imagenAlt`): propuesta «Fotografía de grupo de los músicos de Xaranga El Becuadro» / «Fotografia de grup dels músics de Xaranga El Becuadro», a confirmar cuando exista la foto.

## Descartado

- Marcadores `**…**` en las traducciones: lo descartó el usuario.
- HTML en las traducciones con `innerHTML`: el sanitizador de Angular y la encapsulación de estilos lo hacen frágil.
- Usar `Nosotros.webp` como foto: proporción 1,23:1, no 3:2.
- Dos columnas desde `md`: el texto quedaría demasiado estrecho.

## Fuera de alcance

- Fichas de músicos, estadísticas, contadores animados e historia cronológica.
- Botones adicionales de contratación.
- Servicios, Galería, Contacto, Hero y cabecera.
- Fechas de fundación, actuaciones, premios y cifras exactas o edades.
- Descargar o generar fotografías.
- Actualizar la wiki antes de implementar.
