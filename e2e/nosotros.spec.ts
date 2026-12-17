import { expect, test } from '@playwright/test';

const ANCHOS = [320, 375, 425, 768, 1024, 1440, 1920];
const ANCHO_ESCRITORIO = 1024;

for (const ancho of ANCHOS) {
  const esEscritorio = ancho >= ANCHO_ESCRITORIO;

  test.describe(`nosotros a ${ancho} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      await page.goto('/');
      await expect(page.locator('#nosotros h2')).toBeVisible();
    });

    test('no tiene scroll horizontal', async ({ page }) => {
      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(desborde).toBeLessThanOrEqual(0);
    });

    if (esEscritorio) {
      test('foto y texto van en la misma fila, la foto más ancha y centrados', async ({ page }) => {
        const foto = await page.locator('#nosotros .nosotros__foto').boundingBox();
        const texto = await page.locator('#nosotros .nosotros__texto').boundingBox();

        expect(foto).not.toBeNull();
        expect(texto).not.toBeNull();
        expect(texto!.x).toBeGreaterThanOrEqual(foto!.x + foto!.width);
        expect(foto!.width).toBeGreaterThan(texto!.width);
        const centroFoto = foto!.y + foto!.height / 2;
        const centroTexto = texto!.y + texto!.height / 2;
        expect(Math.abs(centroFoto - centroTexto)).toBeLessThanOrEqual(2);
      });
    } else {
      test('una columna con el orden título, foto, texto y frase', async ({ page }) => {
        const titulo = await page.locator('#nosotros h2').boundingBox();
        const foto = await page.locator('#nosotros .nosotros__foto').boundingBox();
        const parrafo = await page.locator('#nosotros .nosotros__parrafo').first().boundingBox();
        const frase = await page.locator('#nosotros .nosotros__frase').boundingBox();

        expect(titulo!.y + titulo!.height).toBeLessThanOrEqual(foto!.y);
        expect(foto!.y + foto!.height).toBeLessThanOrEqual(parrafo!.y);
        expect(parrafo!.y + parrafo!.height).toBeLessThanOrEqual(frase!.y);
        expect(parrafo!.x).toBeCloseTo(foto!.x, 0);
      });
    }
  });
}

test.describe('navegación a nosotros', () => {
  test.use({ viewport: { width: 1440, height: 800 } });

  test('/#nosotros deja el título visible bajo la cabecera', async ({ page }) => {
    await page.goto('/#nosotros');
    const titulo = page.locator('#nosotros h2');
    await expect(titulo).toBeInViewport();

    const cabecera = await page.locator('header').boundingBox();
    const caja = await titulo.boundingBox();
    expect(caja!.y).toBeGreaterThanOrEqual(cabecera!.y + cabecera!.height - 1);
  });

  test('el enlace Nosotros del menú lleva a la sección', async ({ page }) => {
    await page.goto('/');
    await page.locator('header').getByRole('link', { name: 'Nosotros' }).click();

    await expect(page).toHaveURL(/#nosotros$/);
    await expect(page.locator('#nosotros h2')).toBeInViewport();
  });
});
