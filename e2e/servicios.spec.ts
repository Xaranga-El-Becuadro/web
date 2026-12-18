import { expect, test } from '@playwright/test';

const ANCHOS = [320, 375, 425, 768, 1024, 1440, 1920];
const TARJETAS = '#servicios .tarjeta-servicio';

const columnas = (ancho: number) => (ancho >= 1024 ? 3 : ancho >= 768 ? 2 : 1);

for (const ancho of ANCHOS) {
  test.describe(`servicios a ${ancho} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      await page.goto('/');
      await expect(page.locator('#servicios h2')).toBeVisible();
      await page.locator('#servicios h2').scrollIntoViewIfNeeded();
      await page.waitForLoadState('networkidle');
    });

    test('no tiene scroll horizontal', async ({ page }) => {
      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(desborde).toBeLessThanOrEqual(0);
    });

    test(`muestra ${columnas(ancho)} columna(s) de tarjetas`, async ({ page }) => {
      const cajas = await page.locator(TARJETAS).evaluateAll((els) =>
        els.map((el) => {
          const { x, y } = el.getBoundingClientRect();
          return { x: Math.round(x), y: Math.round(y) };
        }),
      );

      expect(cajas.length).toBe(5);
      const columnasDistintas = new Set(cajas.map((c) => c.x));
      expect(columnasDistintas.size).toBe(columnas(ancho));
      const filas = new Set(cajas.map((c) => c.y));
      expect(filas.size).toBe(Math.ceil(5 / columnas(ancho)));
    });

    test('las tarjetas tienen la misma anchura', async ({ page }) => {
      const anchuras = await page
        .locator(TARJETAS)
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)));

      expect(Math.max(...anchuras) - Math.min(...anchuras)).toBeLessThanOrEqual(1);
    });

    test('la foto es 4:5', async ({ page }) => {
      const foto = await page.locator('#servicios .tarjeta-servicio__imagen').first().boundingBox();

      expect(foto!.height / foto!.width).toBeCloseTo(1.25, 1);
    });

    test('no hay peticiones fallidas ni imágenes rotas', async ({ page }) => {
      const fallos: string[] = [];
      page.on('response', (r) => {
        if (r.status() >= 400) fallos.push(`${r.status()} ${r.url()}`);
      });
      await page.reload();
      for (const imagen of await page.locator(`${TARJETAS} img`).all()) {
        await imagen.scrollIntoViewIfNeeded();
      }
      await page.waitForLoadState('networkidle');

      expect(fallos).toEqual([]);
      await expect(page.locator(`${TARJETAS} img`)).toHaveCount(6);
      await expect(page.locator(`${TARJETAS} app-placeholder`)).toHaveCount(0);
      const rotas = await page
        .locator(`${TARJETAS} img`)
        .evaluateAll((imgs) =>
          imgs
            .filter((i) => !(i as HTMLImageElement).naturalWidth)
            .map((i) => i.getAttribute('src')),
        );
      expect(rotas).toEqual([]);
    });

    test('los estilos no desbordan su contenedor', async ({ page }) => {
      const contenedor = await page.locator('#servicios .l-container').boundingBox();
      const pildoras = await page.locator('#servicios .servicio__estilo').evaluateAll((els) =>
        els.map((el) => {
          const { left, right } = el.getBoundingClientRect();
          return { left, right };
        }),
      );

      expect(pildoras.length).toBe(5);
      for (const p of pildoras) {
        expect(p.left).toBeGreaterThanOrEqual(contenedor!.x - 1);
        expect(p.right).toBeLessThanOrEqual(contenedor!.x + contenedor!.width + 1);
      }
    });
  });
}

test.describe('servicios: interacción', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('el zoom en hover se queda dentro de la caja de la foto', async ({ page }) => {
    await page.goto('/');
    const tarjeta = page.locator(TARJETAS).first();
    await tarjeta.scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    const marco = page.locator('#servicios .tarjeta-servicio__imagen').first();
    const imagen = marco.locator('app-imagen');
    const antes = await imagen.boundingBox();

    await tarjeta.hover();
    await expect
      .poll(async () => (await imagen.boundingBox())!.width)
      .toBeGreaterThan(antes!.width * 1.04);
    expect((await imagen.boundingBox())!.width).toBeLessThan(antes!.width * 1.07);

    const estiloNombre = await tarjeta.locator('.tarjeta-servicio__nombre').evaluate((el) => {
      const estilo = getComputedStyle(el);
      return { grosor: estilo.borderTopWidth, color: estilo.borderTopColor, cursor: estilo.cursor };
    });
    expect(estiloNombre.grosor).toBe('3px');
    expect(estiloNombre.color).toBe('rgb(255, 221, 0)');
    expect(await tarjeta.evaluate((el) => getComputedStyle(el).cursor)).not.toBe('pointer');

    const caja = await marco.boundingBox();
    const overflow = await marco.evaluate((el) => getComputedStyle(el).overflow);
    expect(overflow).toBe('hidden');
    expect(caja!.width).toBeCloseTo(antes!.width, 0);
    expect(caja!.height).toBeCloseTo(antes!.height, 0);
  });

  test('con prefers-reduced-motion la foto no se amplía', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const tarjeta = page.locator(TARJETAS).first();
    await tarjeta.scrollIntoViewIfNeeded();
    const imagen = page.locator('#servicios .tarjeta-servicio__imagen app-imagen').first();
    const antes = await imagen.boundingBox();

    await tarjeta.hover();
    await page.waitForTimeout(400);

    expect((await imagen.boundingBox())!.width).toBeCloseTo(antes!.width, 0);
  });

  test('las tarjetas y los estilos no entran en el orden de tabulación', async ({ page }) => {
    await page.goto('/');
    const enfocables = await page
      .locator('#servicios')
      .evaluate((s) => s.querySelectorAll('a, button, [tabindex]').length);

    expect(enfocables).toBe(0);
  });

  test('/#servicios deja el título visible bajo la cabecera', async ({ page }) => {
    await page.goto('/#servicios');
    const titulo = page.locator('#servicios h2');
    await expect(titulo).toBeInViewport();

    const cabecera = await page.locator('header').boundingBox();
    const caja = await titulo.boundingBox();
    expect(caja!.y).toBeGreaterThanOrEqual(cabecera!.y + cabecera!.height - 1);
  });

  test('el enlace Servicios del menú lleva a la sección', async ({ page }) => {
    await page.goto('/');
    await page.locator('header').getByRole('link', { name: 'Servicios' }).click();

    await expect(page).toHaveURL(/#servicios$/);
    await expect(page.locator('#servicios h2')).toBeInViewport();
  });

  test('cambia de idioma sin recargar', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#servicios h2')).toHaveText('¿Qué hacemos?');
    await page.evaluate(() => ((window as unknown as { marca: number }).marca = 1));

    await page.getByRole('button', { name: 'VAL, Valencià' }).click();

    await expect(page.locator('#servicios h2')).toHaveText('Què fem?');
    await expect(page.locator('#servicios h3').first()).toHaveText('Falles');
    await expect(page.locator('#estilos-titulo')).toHaveText('Què toquem?');
    expect(await page.evaluate(() => (window as unknown as { marca?: number }).marca)).toBe(1);
  });
});
