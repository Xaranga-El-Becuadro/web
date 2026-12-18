import { expect, test } from '@playwright/test';

const ANCHOS = [320, 375, 425, 768, 1024, 1440, 1920];
const ANCHO_ESCRITORIO = 1024;
const ITEMS = '#galeria .galeria__item';

for (const ancho of ANCHOS) {
  const columnas = ancho >= ANCHO_ESCRITORIO ? 2 : 1;

  test.describe(`galería a ${ancho} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      await page.goto('/');
      await page.locator('#galeria h2').scrollIntoViewIfNeeded();
      await expect(page.locator(ITEMS)).toHaveCount(4);
    });

    test('no tiene scroll horizontal', async ({ page }) => {
      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(desborde).toBeLessThanOrEqual(0);
      await page.getByRole('button', { name: 'Ver más' }).click();
      await expect(page.locator(ITEMS)).toHaveCount(8);
      const desbordeTras = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(desbordeTras).toBeLessThanOrEqual(0);
    });

    test(`muestra ${columnas} columna(s)`, async ({ page }) => {
      const xs = await page
        .locator(ITEMS)
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().x)));

      expect(new Set(xs).size).toBe(columnas);
    });
  });
}

test.describe('galería: filtros y «Ver más»', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('#galeria h2').scrollIntoViewIfNeeded();
  });

  test('el título es «En directo» y el fondo es negro', async ({ page }) => {
    await expect(page.locator('#galeria h2')).toHaveText('En directo');
    // Color efectivo: el primero no transparente subiendo desde la sección.
    const fondo = await page.locator('#galeria section').evaluate((el) => {
      for (let nodo: Element | null = el; nodo; nodo = nodo.parentElement) {
        const color = getComputedStyle(nodo).backgroundColor;
        if (color !== 'rgba(0, 0, 0, 0)') return color;
      }
      return 'rgba(0, 0, 0, 0)';
    });
    expect(fondo).toBe('rgb(0, 0, 0)');
  });

  test('«Ver más» suma elementos, se oculta al final y anuncia el total', async ({ page }) => {
    await expect(page.locator('#galeria .galeria__anuncio')).toHaveText('Mostrando 4 de 8');

    await page.getByRole('button', { name: 'Ver más' }).click();

    await expect(page.locator(ITEMS)).toHaveCount(8);
    await expect(page.getByRole('button', { name: 'Ver más' })).toHaveCount(0);
    await expect(page.locator('#galeria .galeria__anuncio')).toHaveText('Mostrando 8 de 8');
  });

  test('los filtros muestran solo fotos o solo vídeos y reinician la cantidad', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Ver más' }).click();
    await expect(page.locator(ITEMS)).toHaveCount(8);

    await page.getByRole('button', { name: 'Vídeos' }).click();
    await expect(page.locator(ITEMS)).toHaveCount(4);
    // Los cuatro vídeos son dos de YouTube y dos de TikTok.
    await expect(page.locator('#galeria app-youtube-player')).toHaveCount(2);
    await expect(page.locator('#galeria app-tiktok-player')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Vídeos' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByRole('button', { name: 'Fotografías' }).click();
    await expect(page.locator(ITEMS)).toHaveCount(4);
    await expect(page.locator('#galeria app-youtube-player')).toHaveCount(0);
    await expect(page.locator('#galeria app-tiktok-player')).toHaveCount(0);

    await page.getByRole('button', { name: 'Todo' }).click();
    await expect(page.locator(ITEMS)).toHaveCount(4);
  });

  test('el bloque de Instagram enlaza al perfil en una pestaña nueva', async ({ page }) => {
    const enlace = page.locator('#galeria .galeria__redes a[href*="instagram.com"]');

    await expect(enlace).toHaveAttribute('href', 'https://www.instagram.com/xarangaelbecuadro/');
    await expect(enlace).toHaveAttribute('target', '_blank');
    await expect(enlace).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

test.describe('navegación a galería', () => {
  test.use({ viewport: { width: 1440, height: 800 } });

  test('/#galeria deja el título visible bajo la cabecera', async ({ page }) => {
    await page.goto('/#galeria');
    const titulo = page.locator('#galeria h2');
    await expect(titulo).toBeInViewport();

    const cabecera = await page.locator('header').boundingBox();
    const caja = await titulo.boundingBox();
    expect(caja!.y).toBeGreaterThanOrEqual(cabecera!.y + cabecera!.height - 1);
  });

  test('el enlace Galería del menú lleva a la sección', async ({ page }) => {
    await page.goto('/');
    await page.locator('header').getByRole('link', { name: 'Galería' }).click();

    await expect(page).toHaveURL(/#galeria$/);
    await expect(page.locator('#galeria h2')).toBeInViewport();
  });
});
