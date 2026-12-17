# web
Web publica Xaranga El Becuadro

Aplicación Angular de una sola página (sin router ni backend) con internacionalización es/ca.

## Comandos

```bash
npm install
npm start                       # servidor de desarrollo en http://localhost:4200
npm run build                   # compilación de producción en dist/
npm test -- --watch=false       # pruebas unitarias (Vitest)
npm run format                  # Prettier
```

## Despliegue

Los hooks de despliegue de Cloudflare se actualizan con:

```bash
curl -X POST "https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/<ID_DEL_HOOK>"
```

El `<ID_DEL_HOOK>` es la credencial del hook: no se escribe en el repositorio, se pide al responsable del despliegue.

## Estructura

- `src/app/core`: configuración e idioma (sin interfaz).
- `src/app/shared/ui`: componentes genéricos reutilizables.
- `src/app/shared/common`: cabecera, pie, selector de idioma y botón de WhatsApp.
- `src/app/features`: inicio, nosotros, servicio, galería y contacto.
- `src/styles`: arquitectura SCSS en seis capas.
- `public/i18n`: traducciones (`es.json`, `ca.json`).
