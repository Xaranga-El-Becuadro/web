import { SEO_CONFIG } from './seo.config';

describe('SEO_CONFIG', () => {
  const entornos = Object.entries(SEO_CONFIG.entornos);

  it('las URLs de los entornos son absolutas y https', () => {
    for (const [, entorno] of entornos) {
      expect(entorno.url.startsWith('https://')).toBe(true);
      expect(() => new URL(entorno.url)).not.toThrow();
    }
  });

  it('solo producción se indexa', () => {
    const indexables = entornos.filter(([, e]) => e.indexar).map(([nombre]) => nombre);

    expect(indexables).toEqual(['produccion']);
  });

  it('ninguna URL de desarrollo usa workers.dev, localhost ni .es', () => {
    const { hostname } = new URL(SEO_CONFIG.entornos.desarrollo.url);

    expect(hostname).not.toContain('workers.dev');
    expect(hostname).not.toContain('localhost');
    expect(hostname.endsWith('.es')).toBe(false);
  });

  it('las páginas indexables empiezan por /', () => {
    for (const pagina of SEO_CONFIG.paginasIndexables) {
      expect(pagina.startsWith('/')).toBe(true);
    }
  });
});
