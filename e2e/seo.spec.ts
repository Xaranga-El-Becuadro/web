import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

interface Textos {
  seo: { titulo: string; descripcion: string };
}

const leer = (idioma: string): Textos =>
  JSON.parse(readFileSync(join(process.cwd(), 'public/i18n', `${idioma}.json`), 'utf-8'));
const ES = leer('es');
const CA = leer('ca');

const descripcion = (page: Page) =>
  page
    .locator('meta[name="description"]')
    .evaluateAll((e) => e.map((m) => m.getAttribute('content')));

async function cambiarA(page: Page, nombre: 'ES, Castellano' | 'VAL, Valencià') {
  await page.getByRole('button', { name: nombre }).click();
}

test.describe('SEO en el navegador', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(ES.seo.titulo);
  });

  test('título y descripción cambian con el idioma y vuelven', async ({ page }) => {
    expect(await descripcion(page)).toEqual([ES.seo.descripcion]);

    await cambiarA(page, 'VAL, Valencià');
    await expect(page).toHaveTitle(CA.seo.titulo);
    expect(await descripcion(page)).toEqual([CA.seo.descripcion]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      CA.seo.titulo,
    );

    await cambiarA(page, 'ES, Castellano');
    await expect(page).toHaveTitle(ES.seo.titulo);
    expect(await descripcion(page)).toEqual([ES.seo.descripcion]);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('no duplica title, descripción ni robots tras varios cambios', async ({ page }) => {
    for (const nombre of [
      'VAL, Valencià',
      'ES, Castellano',
      'VAL, Valencià',
      'ES, Castellano',
    ] as const) {
      await cambiarA(page, nombre);
    }
    await expect(page).toHaveTitle(ES.seo.titulo);

    await expect(page.locator('head title')).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  });

  test('hay un único h1 y la jerarquía de encabezados no salta niveles', async ({ page }) => {
    await expect(page.locator('h1')).toHaveCount(1);

    const niveles = await page
      .locator('h1, h2, h3, h4, h5, h6')
      .evaluateAll((hs) => hs.map((h) => Number(h.tagName.slice(1))));

    expect(niveles[0]).toBe(1);
    niveles.slice(1).forEach((nivel, i) => {
      expect(nivel, `salto de h${niveles[i]} a h${nivel}`).toBeLessThanOrEqual(niveles[i] + 1);
    });
  });

  test('el entorno local no se indexa', async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
  });
});
