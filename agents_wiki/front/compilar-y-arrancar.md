---
description: Comandos para arrancar, compilar, probar y formatear la web
---

# Compilar y arrancar

- `npm install`: instala las dependencias.
- `npm start`: servidor de desarrollo en `http://localhost:4200`.
- `npm run build`: compilación de producción en `dist/web`.
- `npm test -- --watch=false`: pruebas unitarias con Vitest a través de `ng test`.
- `npm run format` y `npm run format:check`: Prettier sobre `src/` y `public/i18n/`.
- Angular CLI 22 con Node 24 y npm. La detección de cambios es zoneless, así que no hay `zone.js`.
- El servidor MCP de Angular CLI está configurado en `/.mcp.json`.
