import { expect, test, type Page } from '@playwright/test';

const ANCHOS = [320, 375, 425, 768, 1024, 1440, 1920];
const DIA = '.calendario__dia[data-fecha]';

/** Va a Contacto y espera a que el calendario, cargado con @defer, tenga días. */
const verCalendario = async (page: Page, ruta = '/') => {
  await page.goto(ruta);
  await page.locator('#contacto h2').scrollIntoViewIfNeeded();
  await expect(page.locator(DIA).first()).toBeVisible();
};

const caja = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

for (const ancho of ANCHOS) {
  test.describe(`calendario a ${ancho} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await verCalendario(page);
    });

    test('no tiene scroll horizontal y cabe en pantalla', async ({ page }) => {
      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(desborde).toBeLessThanOrEqual(0);

      const calendario = await caja(page, 'app-calendario');
      expect(calendario.x).toBeGreaterThanOrEqual(0);
      expect(calendario.x + calendario.width).toBeLessThanOrEqual(ancho);
    });

    test('las siete columnas son visibles y los días son objetivos táctiles de al menos 44 px de alto', async ({
      page,
    }) => {
      const dias = await page.locator(DIA).evaluateAll((botones) =>
        botones.map((b) => {
          const r = b.getBoundingClientRect();
          return { ancho: r.width, alto: r.height };
        }),
      );
      expect(dias.length).toBeGreaterThanOrEqual(28);
      for (const d of dias) {
        expect(d.alto).toBeGreaterThanOrEqual(44);
        expect(d.ancho).toBeGreaterThanOrEqual(30);
      }
    });

    if (ancho < 1024) {
      test('en móvil y tablet el calendario va encima del formulario', async ({ page }) => {
        const calendario = await caja(page, 'app-calendario');
        const formulario = await caja(page, '.contacto__formulario');
        expect(calendario.y + calendario.height).toBeLessThanOrEqual(formulario.y + 1);
        expect(Math.abs(calendario.x - formulario.x)).toBeLessThanOrEqual(1);
      });
    } else {
      test('desde lg el calendario va a la izquierda y el formulario a la derecha, en dos columnas iguales', async ({
        page,
      }) => {
        const titulo = await caja(page, '#contacto h2');
        const calendario = await caja(page, 'app-calendario');
        const formulario = await caja(page, '.contacto__formulario');

        expect(calendario.x).toBeLessThan(formulario.x);
        expect(Math.abs(calendario.y - formulario.y)).toBeLessThanOrEqual(2);
        expect(Math.abs(calendario.width - formulario.width)).toBeLessThanOrEqual(2);
        expect(titulo.y + titulo.height).toBeLessThanOrEqual(calendario.y);
      });
    }
  });
}

test.describe('calendario: reserva de altura', () => {
  for (const ancho of ANCHOS) {
    test(`el hueco reservado coincide con el calendario a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto('/');
      const reserva = page.locator('.contacto__calendario-reserva');
      await expect(reserva).toHaveCount(1);
      const reservada = (await reserva.boundingBox())!.height;

      await page.locator('#contacto h2').scrollIntoViewIfNeeded();
      await expect(page.locator(DIA).first()).toBeVisible();
      const real = await caja(page, 'app-calendario');

      // Un salto de unas decenas de píxeles es aceptable; uno de cientos, no.
      expect(Math.abs(real.height - reservada)).toBeLessThanOrEqual(48);
    });
  }
});

test.describe('calendario: comportamiento', () => {
  test.beforeEach(async ({ context, page }) => {
    // Nada de lo que haga la prueba puede llegar a WhatsApp.
    await context.route('**/wa.me/**', (ruta) => ruta.abort());
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  test('elegir un día disponible rellena el campo de fecha y lo marca en el calendario', async ({
    page,
  }) => {
    await verCalendario(page);
    const dia = page.locator(`${DIA}.calendario__dia--disponible`).first();
    const fecha = (await dia.getAttribute('data-fecha'))!;

    await dia.click();

    await expect(page.locator('#contacto-fecha')).toHaveValue(fecha);
    await expect(page.locator(`[data-fecha="${fecha}"]`)).toHaveClass(
      /calendario__dia--seleccionado/,
    );
    await expect(page.locator('.calendario__mensaje')).toContainText('disponible');
  });

  test('un día ocupado no se puede elegir y se anuncia como tal', async ({ page }) => {
    await verCalendario(page);
    const ocupado = page.locator(`${DIA}.calendario__dia--ocupado`).first();
    const fecha = (await ocupado.getAttribute('data-fecha'))!;
    await expect(ocupado).toHaveAttribute('aria-disabled', 'true');
    await expect(ocupado).toHaveAttribute('aria-label', /Ocupado/);

    // Playwright trata aria-disabled como deshabilitado: se fuerza el clic para comprobar que no hace nada.
    await ocupado.click({ force: true });

    await expect(page.locator('#contacto-fecha')).toHaveValue('');
    expect(fecha).toBeTruthy();
  });

  test('escribir una fecha ocupada invalida el formulario y no abre WhatsApp', async ({ page }) => {
    await verCalendario(page);
    const fecha = (await page
      .locator(`${DIA}.calendario__dia--ocupado`)
      .first()
      .getAttribute('data-fecha'))!;
    await page.locator('#contacto-nombre').fill('Ana');
    await page.locator('#contacto-tipoEvento').selectOption('fallas');
    await page.locator('#contacto-localidad').fill('Silla');
    await page.locator('#contacto-duracion').selectOption({ label: '2 h' });
    await page.locator('#contacto-fecha').fill(fecha);
    const abiertas: string[] = [];
    page.context().on('request', (r) => r.url().includes('wa.me') && abiertas.push(r.url()));

    await page.getByRole('button', { name: /WhatsApp/ }).click();

    await expect(page.locator('#contacto-fecha-error')).toBeVisible();
    await expect(page.locator('#contacto-fecha')).toHaveAttribute('aria-invalid', 'true');
    await page.waitForTimeout(300);
    expect(abiertas).toEqual([]);
  });

  test('escribir una fecha de otro mes cambia el mes del calendario', async ({ page }) => {
    await verCalendario(page);
    const mesInicial = await page.locator('.calendario__mes').innerText();
    const hoy = new Date();
    const lejana = new Date(hoy.getFullYear(), hoy.getMonth() + 3, 10);
    const fecha = `${lejana.getFullYear()}-${String(lejana.getMonth() + 1).padStart(2, '0')}-10`;

    await page.locator('#contacto-fecha').fill(fecha);

    await expect(page.locator('.calendario__mes')).not.toHaveText(mesInicial, { ignoreCase: true });
    await expect(page.locator(`[data-fecha="${fecha}"]`)).toHaveClass(
      /calendario__dia--seleccionado/,
    );
  });

  test('navegar con las flechas de mes y con el teclado', async ({ page }) => {
    await verCalendario(page);
    const mesInicial = await page.locator('.calendario__mes').innerText();
    await expect(page.getByRole('button', { name: 'Mes anterior' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await page.getByRole('button', { name: 'Mes siguiente' }).click();
    await expect(page.locator('.calendario__mes')).not.toHaveText(mesInicial, { ignoreCase: true });

    const activo = page.locator(`${DIA}[tabindex="0"]`);
    await activo.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(DIA + ':focus')).toHaveCount(1);
    await page.keyboard.press('PageUp');
    await expect(page.locator('.calendario__mes')).toHaveText(mesInicial, { ignoreCase: true });
  });

  test('Cancelar quita la selección del calendario', async ({ page }) => {
    await verCalendario(page);
    await page.locator(`${DIA}.calendario__dia--disponible`).first().click();
    await expect(page.locator('[role="gridcell"][aria-selected="true"]')).toHaveCount(1);

    await page.getByRole('button', { name: 'Cancelar' }).click();

    await expect(page.locator('#contacto-fecha')).toHaveValue('');
    await expect(page.locator('[role="gridcell"][aria-selected="true"]')).toHaveCount(0);
  });

  test('si la disponibilidad falla, ningún día es disponible y el formulario sigue operativo', async ({
    page,
  }) => {
    await verCalendario(page, '/?disponibilidad=error');
    await expect(page.locator('.calendario__mensaje')).toContainText('No hemos podido cargar');
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
    await expect(page.locator(`${DIA}.calendario__dia--disponible`)).toHaveCount(0);
    await expect(page.locator(`${DIA}.calendario__dia--desconocido`).first()).toBeVisible();

    // Un día desconocido se puede elegir y el formulario se envía igualmente.
    await page
      .locator(`${DIA}.calendario__dia--desconocido:not([aria-disabled="true"])`)
      .last()
      .click();
    await page.locator('#contacto-nombre').fill('Ana');
    await page.locator('#contacto-tipoEvento').selectOption('fallas');
    await page.locator('#contacto-localidad').fill('Silla');
    // Sin datos del calendario, la hora se escribe a mano.
    await page.locator('#contacto-duracion').selectOption({ label: '2 h' });
    await page.locator('#contacto-hora').fill('12:00');
    const peticion = page.context().waitForEvent('request', (r) => r.url().includes('wa.me'));

    await page.getByRole('button', { name: /WhatsApp/ }).click();

    expect(decodeURIComponent((await peticion).url())).toContain('👤 Nombre: Ana');
  });
});
