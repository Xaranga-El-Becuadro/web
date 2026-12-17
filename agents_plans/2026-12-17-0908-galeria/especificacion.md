---
type: plan
description: Sección Galería («En directo») con fotos y vídeos de YouTube, filtros Todo/Fotografías/Vídeos, «Ver más» de cuatro en cuatro, visor para fotos reales y bloque final hacia Instagram, sobre datos provisionales que se activan con las fotos reales.
sources:
  - resource: /agents_wiki/front/diseno.md
  - resource: /agents_wiki/front/arquitectura.md
  - resource: /agents_wiki/front/datos.md
  - resource: /agents_wiki/front/i18n.md
---

# Especificación: sección Galería

Convertir el esqueleto actual de la sección Galería, entre Servicios y Contacto, en una galería multimedia terminada: fotografías y vídeos de YouTube con filtros, carga progresiva y enlace al Instagram de la xaranga.

## Intención

La galería actual es un esqueleto: tres elementos provisionales (dos placeholders y el vídeo del concurso de Cullera, parte 2), sin filtros, sin visor de fotografías y sin salida a Instagram. Quien visita la web debe poder conocer el ambiente de las actuaciones antes de contratar. Las fotografías definitivas llegarán después: la sección debe quedar terminada ahora y activarse con las fotos reales cambiando solo el fichero de datos, sin tocar la estructura.

## Contexto

- Componente existente: `src/app/features/galeria/` (`galeria.ts`, `.html`, `.scss`, `.spec.ts`, `galeria.model.ts`, `galeria.data.ts`). Hoy pinta `app-imagen` (sin `origen`) y `app-youtube-player` en `l-grid--3`, sobre `l-section--alt`.
- Montaje en `src/app/app.html`: `app-galeria#galeria` entre `app-servicio#servicios` y `app-contacto#contacto`.
- Vídeo real: `k0BMZufJfhw`, clave `galeria.videoConcurso`, solo definido en `galeria.data.ts`.
- Reutilizables de `src/app/shared/ui/`: `app-imagen`, `app-placeholder`, `app-youtube-player`, `app-visor-imagen`, `multimedia.model.ts` (`Proporcion`, `PROPORCIONES`, `ImagenVisor`).
- `src/app/core/config/redes-sociales.config.ts`: las cuatro redes tienen `url: ''`. No existe icono de Instagram.
- `public/images/galeria/` contiene `act1.svg`, que en realidad es un JPEG sin seguimiento en git y que nada referencia. No se toca.
- Referentes visuales: Nosotros (`l-section` sin `--alt`, dos columnas desde `lg`) y Servicios (`l-grid`).
- No existen skills `/do-test*`. Hay pruebas unitarias con Vitest, e2e con Playwright (`e2e/cabecera.spec.ts`, `e2e/nosotros.spec.ts`) y el subagente falsador en `.claude/skills/do-skill/subagents/falsador.md`.

## Quién lo usa

Ayuntamientos, comisiones falleras y festeras, particulares, empresas y público general, en castellano o valenciano, sobre todo desde móvil.

## Requisitos

- `h2` «En directo» / «En directe». Fondo negro (sin `l-section--alt`), título blanco, tipografía corporativa, detalles amarillos y verdes, sin salpicaduras. Coherente con Nosotros y Servicios.
- Escritorio (desde `lg`): dos columnas de igual anchura. Móvil: una columna con el elemento a todo el ancho y su proporción. Si el último elemento visible es impar, ocupa las dos columnas, centrado y con ancho máximo.
- Datos: unión discriminada en `galeria.model.ts` e `galeria.data.ts` con `readonly`, `as const` y `satisfies`. Imagen: `id`, `tipo: 'imagen'`, `ruta?`, `claveAlt`, `proporcion?`. Vídeo: `id`, `tipo: 'video'`, `idYoutube`, `claveTitulo`, `proporcion?`. El orden del array es el orden de la web.
- Datos provisionales: seis placeholders `actuacion-01…06` sin `ruta` y el vídeo de Cullera (7 elementos). Sin peticiones a rutas inexistentes. Los SVG provisionales no se eliminan.
- Filtros Todo / Fotografías / Vídeos («Tot» / «Fotografies» / «Vídeos»): botones con `aria-pressed`, siempre los tres, inicial «Todo», estado con signals y `computed()`, la colección original no se modifica. Mensaje traducible si el filtro no tiene elementos.
- «Ver más» / «Veure més»: al inicio cuatro elementos, cuatro más por pulsación, se mantienen los ya visibles, desaparece sin más elementos o con cuatro o menos, se reinicia a cuatro al cambiar de filtro. `@for` con `track` por `id`.
- Accesibilidad de «Ver más»: el foco se queda en el botón y una región `aria-live="polite"` anuncia «Mostrando X de Y». Si el botón desaparece, el foco pasa al primer elemento nuevo.
- Fotografías: `object-fit: cover`, carga diferida, alt traducible, 16:9 preferente (1920×1080), fotografía completa en el visor. Los placeholders no se amplían.
- Visor (`app-visor-imagen`): recibe solo las fotos reales de la colección visible; los vídeos y los placeholders se excluyen. El índice de apertura es correcto con elementos intercalados. Navegación circular, teclado, Escape, botón, clic fuera, scroll bloqueado, foco restaurado, contador y **gestos de deslizamiento (hoy no existen; se añaden al visor compartido)**.
- Vídeos: `app-youtube-player` (facade, iframe tras la interacción, pantalla completa, controles, enlace alternativo a YouTube), 16:9 y 9:16, sin reproducción automática al entrar. Un vídeo que sale por un cambio de filtro se destruye y no suena en segundo plano. No se abren en el visor. Miniaturas automáticas de YouTube.
- Instagram: bloque final «¿Quieres ver más?» / «Vols vore'n més?» con texto y botón con icono, colores corporativos, nueva pestaña con `rel="noopener noreferrer"`. La URL sale de `redes-sociales.config.ts` (se rellena con `https://www.instagram.com/xarangaelbecuadro/`) y el bloque se oculta si está vacía.
- i18n: mismas claves en `es.json` y `ca.json` para título, filtros, «Ver más», vacío, «Mostrando X de Y», alts, títulos de vídeo, Instagram y atributos de accesibilidad. No se duplican las claves de `multimedia.*`.
- Mobile First, sin scroll horizontal a 320, 375, 425, 768, 1024, 1440 y 1920 px. `prefers-reduced-motion`, foco visible, contraste AA, ancla `#galeria`.
- Rendimiento: solo se renderizan los elementos visibles, imágenes diferidas, iframes creados solo tras la interacción, dimensiones reservadas, sin listeners innecesarios.
- Sin backend, sin YouTube Data API, sin vídeos locales, sin dependencias nuevas.

## Criterios de aceptación

- [ ] La galería muestra fotografías (placeholders) y vídeos, con título «En directo» / «En directe».
- [ ] Los tres filtros funcionan y el activo se distingue; el mensaje de vacío es traducible.
- [ ] «Ver más» añade cuatro elementos, se oculta al agotar y se reinicia al cambiar de filtro.
- [ ] El vídeo de Cullera se conserva, se reproduce dentro de la web y no arranca solo.
- [ ] Una foto real se amplía; un placeholder no. El visor funciona con contenido mixto, circular, con teclado y con swipe.
- [ ] El bloque de Instagram abre el perfil en una pestaña nueva y se oculta si la URL está vacía.
- [ ] Cambiar de idioma funciona sin recargar y las claves coinciden en ambos idiomas.
- [ ] Dos columnas desde `lg`, una en móvil, sin hueco con elementos impares y sin scroll horizontal en los siete anchos.
- [ ] `#galeria` deja el título visible bajo la cabecera.
- [ ] Los tests unitarios y e2e pasan, el falsador da PASS y `npm run build` compila.

## Decisiones

- **Proyecto nuevo `2026-12-17-0908-galeria`**: es una funcionalidad distinta de Nosotros.
- **Se añade el swipe al visor compartido**: el usuario lo pidió y no existe; no cambia la API pública del visor.
- **URL de Instagram `https://www.instagram.com/xarangaelbecuadro/` en el config y bloque oculto si queda vacía**: la URL la dio el usuario; el config es la única fuente de la URL.
- **Seis placeholders más el vídeo (7 elementos)**: permite ver y probar «Ver más» y los filtros antes de tener fotos.
- **Último elemento impar a dos columnas, centrado y con ancho máximo**: evita el hueco sin ampliar un vídeo 16:9 en pantallas grandes.
- **El foco se queda en «Ver más» con región `aria-live`**: evita saltos de scroll.
- **Siempre los tres filtros**: interfaz estable; el mensaje de vacío cubre el caso sin elementos.
- **Tests: Vitest + un e2e Playwright + falsador**: no existen skills `/do-test*`.

## Dudas pendientes

- Nada. El perfil correcto es `xarangaelbecuadro` (sin doble «a»), confirmado por el usuario.

## Descartado

- Paginación por rutas: lo excluye el usuario.
- Miniaturas locales de YouTube: se conservan las automáticas.
- Abrir vídeos en el visor: lo excluye el usuario.
- Ocultar filtros sin elementos: el mensaje de vacío dejaría de verse.
- Botón de Instagram deshabilitado sin URL: se oculta el bloque entero.

## Fuera de alcance

- Formulario de contratación, agenda, patrocinadores, backend, base de datos y panel de carga de fotos.
- API de Instagram, publicaciones incrustadas y YouTube Data API.
- Modificar el Hero, el vídeo promocional de Inicio u otras funcionalidades.
- Fotografías reales, generarlas o descargarlas; tocar `act1.svg`.
- Actualizar la wiki antes de implementar.
