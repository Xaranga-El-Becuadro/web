import { expect, test } from '@playwright/test';

const ANCHOS = [320, 375, 425, 768, 1024, 1440, 1920];
const CAMPOS = [
  'nombre',
  'tipoEvento',
  'fecha',
  'duracionHoras',
  'duracionMinutos',
  'hora',
  'localidad',
  'observaciones',
];

// Los campos van en dos columnas si caben dos de al menos 15 rem (240 px) con su separación de
// 24 px (`--space-5`); si no, en una.
const columnasCampos = (anchoCampos: number) => (anchoCampos >= 2 * 240 + 24 ? 2 : 1);

const rellenarValido = async (page: import('@playwright/test').Page) => {
  await page.locator('#contacto-nombre').fill('Ana');
  await page.locator('#contacto-tipoEvento').selectOption('fallas');
  // 2099 queda fuera de la ventana del calendario: no se puede comprobar y la hora se escribe a mano.
  await page.locator('#contacto-fecha').fill('2099-06-15');
  await page.locator('#contacto-duracionHoras').fill('2');
  await page.locator('#contacto-hora').fill('18:30');
  await page.locator('#contacto-localidad').fill('Silla');
};

for (const ancho of ANCHOS) {
  test.describe(`contacto a ${ancho} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 800 });
      await page.goto('/');
      await page.locator('#contacto h2').scrollIntoViewIfNeeded();
      await expect(page.locator('#contacto h2')).toBeVisible();
    });

    test('no tiene scroll horizontal', async ({ page }) => {
      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );

      expect(desborde).toBeLessThanOrEqual(0);
    });

    test('muestra los campos en una o dos columnas según el espacio, en el orden del diseño', async ({
      page,
    }) => {
      const anchoCampos = (await page.locator('.contacto__campos').boundingBox())!.width;
      const cajas = await Promise.all(
        CAMPOS.map(async (campo) => {
          const caja = (await page.locator(`#contacto-${campo}`).boundingBox())!;
          return { campo, x: Math.round(caja.x), y: Math.round(caja.y) };
        }),
      );
      const sinObservaciones = cajas.filter(
        (c) => c.campo !== 'observaciones' && c.campo !== 'duracionMinutos',
      );

      expect(new Set(sinObservaciones.map((c) => c.x)).size).toBe(columnasCampos(anchoCampos));
      const ordenados = [...cajas]
        .sort((a, b) => Math.round(a.y / 4) - Math.round(b.y / 4) || a.x - b.x)
        .map((c) => c.campo);
      expect(ordenados).toEqual(CAMPOS);
    });

    test('desde lg el título va encima y el formulario a la derecha del calendario', async ({
      page,
    }) => {
      const titulo = (await page.locator('#contacto h2').boundingBox())!;
      const calendario = (await page.locator('.contacto__calendario').boundingBox())!;
      const nombre = (await page.locator('#contacto-nombre').boundingBox())!;

      expect(calendario.y).toBeGreaterThan(titulo.y);
      if (ancho >= 1024) {
        expect(nombre.x).toBeGreaterThan(calendario.x + calendario.width - 1);
      } else {
        expect(nombre.y).toBeGreaterThan(calendario.y + calendario.height - 1);
      }
    });
  });
}

test.describe('contacto: comportamiento', () => {
  test.beforeEach(async ({ context, page }) => {
    // Nada de lo que haga la prueba puede llegar a WhatsApp.
    await context.route('**/wa.me/**', (ruta) => ruta.abort());
    await page.goto('/');
  });

  test('«Contrátanos» deja el título visible bajo la cabecera', async ({ page }) => {
    await page.locator('header a[href="#contacto"]').first().click();
    const titulo = page.locator('#contacto h2');
    await expect(titulo).toBeInViewport();

    const cabecera = (await page.locator('header').boundingBox())!;
    const caja = (await titulo.boundingBox())!;
    expect(caja.y).toBeGreaterThanOrEqual(cabecera.y + cabecera.height - 1);
  });

  test('enviar vacío muestra errores, enfoca el primer campo y no abre ninguna pestaña', async ({
    context,
    page,
  }) => {
    const abiertas: string[] = [];
    context.on('page', (nueva) => abiertas.push(nueva.url()));
    await page.locator('#contacto-nombre').scrollIntoViewIfNeeded();

    await page.getByRole('button', { name: /WhatsApp/ }).click();

    await expect(page.locator('#contacto-nombre-error')).toBeVisible();
    await expect(page.locator('#contacto-fecha-error')).toBeVisible();
    await expect(page.locator('#contacto-nombre')).toBeFocused();
    await expect(page.locator('#contacto-nombre')).toHaveAttribute('aria-invalid', 'true');
    await page.waitForTimeout(300);
    expect(abiertas).toEqual([]);
  });

  test('enviar válido abre WhatsApp con el mensaje preparado y sin aviso', async ({
    context,
    page,
  }) => {
    await page.locator('#contacto-nombre').scrollIntoViewIfNeeded();
    await rellenarValido(page);
    const peticion = page.context().waitForEvent('request', (r) => r.url().includes('wa.me'));

    await page.getByRole('button', { name: /WhatsApp/ }).click();

    const url = decodeURIComponent((await peticion).url());
    expect(url).toContain('https://wa.me/34681894826?text=');
    expect(url).toContain('👤 Nombre: Ana');
    expect(url).toContain('📅 Fecha: 15/06/2099');
    await expect(page.locator('#contacto [role="alert"]')).toHaveCount(0);
  });

  test('Cancelar vacía el formulario y tras enviar también queda vacío', async ({ page }) => {
    await page.locator('#contacto-nombre').scrollIntoViewIfNeeded();
    await rellenarValido(page);

    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.locator('#contacto-nombre')).toHaveValue('');
    await expect(page.locator('#contacto-tipoEvento')).toHaveValue('');

    await rellenarValido(page);
    const peticion = page.context().waitForEvent('request', (r) => r.url().includes('wa.me'));
    await page.getByRole('button', { name: /WhatsApp/ }).click();
    await peticion;
    await expect(page.locator('#contacto-nombre')).toHaveValue('');
  });

  test('cargar el formulario no hace peticiones a terceros', async ({ page }) => {
    const externas: string[] = [];
    page.on('request', (peticion) => {
      const url = new URL(peticion.url());
      if (url.hostname !== 'localhost' && !url.hostname.endsWith('ytimg.com')) {
        externas.push(peticion.url());
      }
    });

    await page.reload();
    await page.locator('#contacto h2').scrollIntoViewIfNeeded();
    await rellenarValido(page);
    await page.waitForLoadState('networkidle');

    expect(externas).toEqual([]);
  });

  test('cambiar de idioma conserva los datos y retraduce el formulario', async ({ page }) => {
    await page.locator('#contacto-nombre').scrollIntoViewIfNeeded();
    await rellenarValido(page);

    await page.getByRole('button', { name: 'VAL, Valencià' }).click();

    await expect(page.locator('#contacto h2')).toHaveText('Muntem una festa?', {
      ignoreCase: true,
    });
    await expect(page.locator('#contacto-nombre')).toHaveValue('Ana');
    await expect(page.locator('#contacto-tipoEvento')).toHaveValue('fallas');
    await expect(page.locator('label[for="contacto-fecha"]')).toContainText(
      "Data de l'esdeveniment",
    );
  });
});
