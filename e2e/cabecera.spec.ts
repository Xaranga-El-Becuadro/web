import { expect, test, type Page } from '@playwright/test';

const ANCHOS = [320, 375, 768, 1024, 1440, 1920];
const ANCHO_ESCRITORIO = 1024;

async function abrirMenuSiHaceFalta(page: Page, ancho: number): Promise<void> {
  if (ancho < ANCHO_ESCRITORIO) {
    await page.getByRole('button', { name: 'Abrir menú' }).click();
  }
}

for (const ancho of ANCHOS) {
  const esEscritorio = ancho >= ANCHO_ESCRITORIO;

  test.describe(`cabecera a ${ancho} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      await page.goto('/');
      await expect(page.locator('header')).toBeVisible();
    });

    test('no tiene scroll horizontal', async ({ page }) => {
      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(desborde).toBeLessThanOrEqual(0);
    });

    test(`mide ${esEscritorio ? 80 : 64} px de alto`, async ({ page }) => {
      const caja = await page.locator('header').boundingBox();

      expect(caja?.height).toBe(esEscritorio ? 80 : 64);
    });

    test(`muestra ${esEscritorio ? 'el menú completo' : 'la hamburguesa'}`, async ({ page }) => {
      const cabecera = page.locator('header');
      const hamburguesa = cabecera.getByRole('button', { name: /menú/ });
      const enlace = cabecera.getByRole('link', { name: 'Servicios' });

      if (esEscritorio) {
        await expect(hamburguesa).toBeHidden();
        await expect(enlace).toBeVisible();
        await expect(cabecera.getByRole('link', { name: 'Contrátanos' })).toBeVisible();
      } else {
        await expect(hamburguesa).toBeVisible();
        await expect(enlace).toBeHidden();
      }
    });

    test('el panel móvil se abre y se cierra con Escape', async ({ page }) => {
      test.skip(esEscritorio, 'El panel solo existe bajo 1024 px');
      const boton = page.getByRole('button', { name: 'Abrir menú' });
      const enlace = page.locator('header').getByRole('link', { name: 'Servicios' });

      await boton.click();
      await expect(enlace).toBeVisible();
      await expect(page.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );

      await page.keyboard.press('Escape');
      await expect(enlace).toBeHidden();
      await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeFocused();
    });

    test('un enlace lleva a su sección sin quedar tapada', async ({ page }) => {
      await abrirMenuSiHaceFalta(page, ancho);
      await page.locator('header').getByRole('link', { name: 'Servicios' }).click();

      await expect(page).toHaveURL(/#servicios$/);
      await expect
        .poll(async () => (await page.locator('#servicios').boundingBox())?.y ?? -1)
        .toBeGreaterThanOrEqual(esEscritorio ? 79 : 63);
      await expect
        .poll(async () => (await page.locator('#servicios').boundingBox())?.y ?? -1)
        .toBeLessThanOrEqual(esEscritorio ? 82 : 66);
    });

    test('el foco con Tab es visible y sigue el orden de la cabecera', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'webkit', 'WebKit no enfoca enlaces con Tab por defecto');
      await page.keyboard.press('Tab');
      await expect(page.locator('.cabecera__marca')).toBeFocused();

      const contorno = await page.evaluate(() => {
        const estilo = getComputedStyle(document.activeElement as Element);
        return { estilo: estilo.outlineStyle, ancho: parseFloat(estilo.outlineWidth) };
      });
      expect(contorno.estilo).not.toBe('none');
      expect(contorno.ancho).toBeGreaterThan(0);

      await page.keyboard.press('Tab');
      if (esEscritorio) {
        await expect(page.locator('header').getByRole('link', { name: 'Nosotros' })).toBeFocused();
      } else {
        // Con el panel cerrado, sus enlaces no reciben foco: el siguiente es el selector.
        await expect(page.locator('header').getByRole('button', { name: /^ES/ })).toBeFocused();
      }
    });
  });
}
