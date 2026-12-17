---
description: Guía para registrar el dominio en Google Search Console, verificarlo con un TXT en Cloudflare, enviar el sitemap y solicitar la indexación
---

# Search Console

- Se hace una sola vez, cuando `https://xarangaelbecuadro.com` está operativo y desplegado el Worker de producción ([despliegue](despliegue.md)).
- No se instala Analytics ni Tag Manager.

## Pasos

- Crear una propiedad de tipo **Dominio** con `xarangaelbecuadro.com`.
- Verificarla con el registro `TXT` que indica Google, añadido en el DNS de Cloudflare.
- Enviar `https://xarangaelbecuadro.com/sitemap.xml` en el apartado de Sitemaps; debe quedar con estado «correcto».
- Inspeccionar `https://xarangaelbecuadro.com/` y solicitar la indexación; debe aparecer «indexada» o «en cola».
- Revisar de vez en cuando cobertura, consultas y rendimiento.

## Antes y después

- Producción debe servir `index, follow` y su `canonical` ([SEO y metadatos](seo.md)); desarrollo no se registra.
- Las métricas de campo (LCP, CLS, INP de usuarios reales) dependen de los datos de Search Console cuando haya tráfico; las de laboratorio de Lighthouse no las sustituyen.
