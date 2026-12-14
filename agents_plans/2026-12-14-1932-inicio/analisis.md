---
type: plan
description: Qué existe y qué falta para el hero: reutilizables, contraste del botón sobre verde, recursos ausentes y riesgos.
sources:
  - resource: especificacion.md
---

# Análisis: sección Inicio (Hero)

Qué se reutiliza, qué hay que crear y qué riesgos tiene el hero.

## Intención

Saber antes de diseñar qué cubre ya el sistema y dónde choca con lo pedido, para tocar lo mínimo.

## Contexto

- Wiki: [diseño](/agents_wiki/front/diseno.md), [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md), [ADR](/agents_wiki/front/ADR.md) (último ADR-20).
- Código: `src/app/features/inicio/*`, `src/app/shared/ui/componentes/youtube-player/*`, `src/styles/s04_components/_c-button.scss`, `src/styles/s03_base/_tokens.scss`, `src/app/app.html`.

## Situación actual

- `inicio` tiene h1 con `c-title`, un párrafo de relleno (`inicio.subtitulo`) y `app-youtube-player` sin id.
- `app.html` ya monta `<app-inicio id="inicio" />` y existe `#contacto`; la cabecera enlaza `#inicio` y `#contacto`. No hay router.
- `youtube-player`: id inválido o null → placeholder de vídeo; id válido → facade, iframe `youtube-nocookie` solo tras clic.
- `c-button--primary` (amarillo, texto negro), `__icon` y `--lg` existen.
- Tokens: `--color-bg-accent` (verde), `--color-text-inverse` (negro), `--font-size-h1` (máx. 4,5 rem), `--header-height` 4 rem (5 desde `lg`).
- La wiki declara tema oscuro único.

## Datos y entidades implicados

`VIDEO_INICIO` (`videoId: string | null`, `miniatura: string`) en `inicio.data.ts`. Sin modelos nuevos.

## Flujos y casos de uso

Entrar → ver el hero → pulsar el botón (salto a `#contacto`) o pulsar Play (se carga el iframe en el sitio). Sin id: placeholder.

## Restricciones

- `features` solo importa `shared` y `core`. Sin dependencias nuevas, sin router.
- Texto visible solo con ngx-translate. No inventar id de vídeo ni datos.

## Riesgos

- **Contraste**: amarillo `#ffdd00` sobre verde `#20e600` ≈ 1,2:1; el botón y el anillo de foco amarillo no se distinguen. Se resuelve con borde y foco negros.
- **Desbordamiento a 320 px**: «EL BECUADRO» en Anton con tamaño grande; se verifica visualmente.
- **Scroll horizontal** por salpicaduras absolutas: `overflow: clip` en la sección.
- **Recursos ausentes**: SVG y portada no existen.
- **Wiki**: el hero verde contradice «tema oscuro único»; se documenta como excepción.

## Decisiones

- **Borde negro en el botón** (`c-button--on-accent`): único cambio a un componente existente, necesario para el contraste.
- **El subtítulo provisional desaparece**: no está en el diseño pedido.

## Dudas pendientes

- Las de la especificación.

## Descartado

- Nada.

## Fuera de alcance

- Lo de la especificación.
