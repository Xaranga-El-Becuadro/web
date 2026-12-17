---
type: plan
description: Sección Servicios definitiva (¿Qué hacemos?) con seis tarjetas de servicio con foto 4:5 y apartado de estilos musicales (¿Qué tocamos?), bilingüe, en 1/2/3 columnas y generada desde datos.
sources:
  - resource: /agents_wiki/front/diseno.md
  - resource: /agents_wiki/front/arquitectura.md
  - resource: /agents_wiki/dominio/servicios.md
---

# Especificación: sección Servicios

Sustituir las tres tarjetas provisionales de Servicios, entre Nosotros y Galería, por la presentación definitiva de los tipos de actuación de Xaranga El Becuadro y de los estilos musicales que interpreta. Debe transmitir juventud, diversión, energía y versatilidad.

## Intención

La sección actual es un esqueleto: tres tarjetas «Servicio 1/2/3» con borde y sin imagen. Quien visita la web necesita ver de un vistazo para qué eventos se contrata la xaranga y qué música toca. Las fotos definitivas llegarán más tarde: la sección debe quedar terminada ahora, con imágenes provisionales, y poder cambiar de foto, añadir o quitar servicios y estilos solo editando datos y traducciones.

## Contexto

- Feature existente: `src/app/features/servicio/` (`servicio.ts/.html/.scss/.spec.ts`, `servicio.model.ts`, `servicio.data.ts` y `componentes/tarjeta-servicio/`). Hoy usa `l-grid--3` y tarjetas con borde.
- Reutilizables: `app-imagen` (con `origen` nulo o con error pinta el placeholder y reserva la proporción), `PROPORCIONES.servicio` (4/5, ya definida), `c-title`, `l-section`, `l-container`, `l-grid`, tokens de [diseño](/agents_wiki/front/diseno.md). Capas en [arquitectura](/agents_wiki/front/arquitectura.md).
- La cabecera ya enlaza `#servicios` (`app.html` pone el `id`), detecta la sección activa y deja `scroll-padding-top`.
- [Dominio de servicios](/agents_wiki/dominio/servicios.md) lista Fiestas patronales, Bodas, Fallas y Despedidas; no menciona Moros y Cristianos ni Semana Santa. El usuario ha elegido los servicios de los ficheros de imagen existentes (ver Decisiones).
- En `public/images/servicios/` hay seis ficheros `.svg` que **en realidad son JPEG** idénticos de 1060×706 (3:2), sin seguimiento en git, del usuario. Un `<img>` con extensión `.svg` no los muestra.
- No existen skills `/do-test*`. Hay pruebas unitarias con Vitest y e2e con Playwright (`e2e/nosotros.spec.ts` como modelo). El falsador está en `/.claude/skills/do-skill/subagents/falsador.md`; en Nosotros se aplicó con el perfil Falsador de `k-skill`.

## Quién lo usa

Ayuntamientos, comisiones falleras y festeras, particulares y empresas que valoran contratar la xaranga, en castellano o valenciano, sobre todo desde móvil.

## Requisitos

- `h2` «¿Qué hacemos?» / «Què fem?», con la misma jerarquía visual que el de Nosotros. Fondo negro (`l-section` sin `--alt`), sin salpicaduras ni animaciones excesivas.
- Seis servicios generados con `@for` (`track servicio.id`) a partir de `servicio.data.ts`; sin repetir HTML a mano.
- Cada tarjeta: foto 4:5, nombre en mayúsculas con la tipografía de títulos y descripción breve. Sin borde, sin fondo propio y sin sombra. Zoom suave de la imagen al pasar el ratón, contenido en su caja, desactivado con `prefers-reduced-motion`. La tarjeta no es interactiva.
- Rejilla: 1 columna en móvil, 2 desde `md` y 3 desde `lg`; tarjetas de la misma anchura; se adapta sola si cambia el número de servicios (con seis: dos filas de tres en escritorio).
- Fotos: carga diferida, `object-fit: cover`, texto alternativo traducible. Mientras no haya definitivas se usan las seis imágenes provisionales del usuario; si una falta o falla, placeholder 4:5 sin romper la maquetación.
- Apartado «¿Qué tocamos?» / «Què toquem?» bajo las tarjetas: etiquetas informativas (no parecen botones) con colores corporativos, flexibles y responsive, configurables desde datos. Sin repertorio completo ni títulos de canciones.
- Textos en `es.json` y `ca.json` con las mismas claves; cambio de idioma sin recargar. Sin precios ni tarifas.
- `#servicios` sigue funcionando, el título no queda tapado por la cabecera y no se introduce Router ni `id` duplicados.
- Mobile First, sin scroll horizontal de 320 a 1920 px; jerarquía `h2` → `h3`; contraste AA.

## Criterios de aceptación

- [ ] Las tarjetas se generan desde `servicio.data.ts` y hay una por servicio.
- [ ] `tarjeta-servicio` es reutilizable dentro de la feature y no es interactiva.
- [ ] Se ven las imágenes provisionales en 4:5 y, sin foto o con error, el placeholder 4:5.
- [ ] 1 columna bajo `md`, 2 desde `md` y 3 desde `lg`, con anchuras uniformes.
- [ ] Los estilos musicales se pintan desde datos y no son clicables.
- [ ] Cambio es/ca sin recargar y mismas claves en ambos JSON.
- [ ] No hay peticiones a ficheros inexistentes ni scroll horizontal a 320, 375, 425, 768, 1024, 1440 y 1920 px.
- [ ] `#servicios` navega bien y el título no queda tapado.
- [ ] Los colores salen de tokens; sin valores sueltos.
- [ ] Los tests unitarios y e2e pasan y `npm run build` compila.

## Decisiones

- **Proyecto nuevo `2026-12-17-0905-servicios`**: funcionalidad distinta de Nosotros.
- **Servicios: Fallas, Fiestas patronales, Moros y Cristianos, Semana Santa, Despedidas y Eventos privados**: el usuario eligió los que coinciden con los ficheros de imagen existentes en lugar de la lista del prompt. Bodas queda fuera por no tener imagen.
- **Los seis `.svg` (JPEG) se renombran a `.jpg` y se usan como provisionales**: decisión del usuario; son suyos y no se borran, solo se renombran (ver el [diseño](diseno.md)).
- **Tarjeta sin borde, fondo ni sombra, con zoom suave y no interactiva**: pedido en el prompt.
- **Rejilla 1/2/3 con un modificador nuevo de `l-grid`**: reutiliza los breakpoints existentes.
- **Estilos musicales: los ocho propuestos como etiquetas informativas, pendientes de confirmar**.
- **Pruebas unitarias + e2e de Playwright, con revisión de falsador**.

## Dudas pendientes

- Los estilos musicales reales (la lista actual es una propuesta).
- Texto de Semana Santa y textos alternativos: redactados por el plan, a validar.
- Si Bodas se incorporará más adelante.

## Discrepancias

- [`dominio/servicios.md`](/agents_wiki/dominio/servicios.md) lista Bodas, y el formulario de [contratación](/agents_wiki/dominio/contratacion.md) tiene el tipo de evento; este plan no incluye Bodas y sí Moros y Cristianos y Semana Santa. La wiki se actualiza al implementar; el tipo de evento del formulario se decide en el plan de Contacto.
- El prompt original propone «Fiestas populares» y rutas `.webp`; se usan «Fiestas patronales» y `.jpg` provisionales por decisión posterior del usuario.

## Descartado

- Incluir Bodas sin imagen ni decisión del usuario.
- Usar los `.svg` con su extensión: no se renderizan.
- Tarjetas con borde o clicables: no tienen acción asociada.
- Descargar o generar fotografías.

## Fuera de alcance

- Precios, tarifas, calculadora de presupuestos.
- Formulario de contratación y preselección de servicios.
- Repertorio completo y nombres de canciones.
- Galería, patrocinadores, backend y Angular Router.
- Actualizar la wiki antes de implementar.
