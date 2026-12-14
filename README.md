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

## Estructura

- `src/app/core`: configuración e idioma (sin interfaz).
- `src/app/shared/ui`: componentes genéricos reutilizables.
- `src/app/shared/common`: cabecera, pie, selector de idioma y botón de WhatsApp.
- `src/app/features`: inicio, nosotros, servicio, galería, patrocinador y contacto.
- `src/styles`: arquitectura SCSS en seis capas.
- `public/i18n`: traducciones (`es.json`, `ca.json`).
