import { test, expect, type Page } from '@playwright/test';
import { adminApi, creds, deleteProductsMatching, login, watchProblems } from './helpers';

test.skip(!creds.slug || !creds.user || !creds.pass, 'Faltan credenciales E2E en .env.e2e.local');

/** Categoría fija de estas pruebas: no hay forma de borrarla por API, así que se reutiliza entre ejecuciones. */
const CATEGORY = 'Categoría e2e filtros';

const rowsWith = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });

test('panel «Filtros»: buscar en un campo, coincidencia y categoría', async ({ page, request }) => {
  const problems = watchProblems(page);
  const admin = await adminApi(request);
  // SKU que se parecen: «<stamp>01» está contenido en los tres, al principio en dos y exacto en uno
  const stamp = `E2ES${Date.now().toString().slice(-6)}`;
  const exact = { name: `Prenda e2e filtro exacta ${stamp}`, sku: `${stamp}01` };
  const prefix = { name: `Prenda e2e filtro empieza ${stamp}`, sku: `${stamp}010` };
  const inside = { name: `Prenda e2e filtro contiene ${stamp}`, sku: `X${stamp}01` };

  try {
    const categories = (await admin.call<Array<{ id: string; name: string }>>('GET', '/products/categories')).data;
    const categoryId = categories.find((c) => c.name === CATEGORY)?.id ?? (await admin.call<{ id: string }>('POST', '/products/categories', { name: CATEGORY })).data.id;
    const create = (product: { name: string; sku: string }, category?: string) =>
      admin.call('POST', '/products/simple', { name: product.name, description: '', sku: product.sku, purchasePrice: 4, salePrice: 10, ...(category ? { categoryId: category } : {}) });
    expect((await create(exact)).status).toBeLessThan(300);
    expect((await create(prefix, categoryId)).status).toBeLessThan(300);
    expect((await create(inside)).status).toBeLessThan(300);

    await login(page);
    await page.goto('/inventario/productos');
    await page.waitForLoadState('networkidle');

    const search = page.getByLabel('Buscar producto');
    await expect(search).toHaveAttribute('placeholder', 'Buscar por nombre, SKU o código de barras…');
    await search.fill(`${stamp}01`);
    await search.press('Enter');
    // Por defecto: contiene, en todos los campos
    for (const product of [exact, prefix, inside]) await expect(rowsWith(page, product.name)).toHaveCount(1);

    const filtersButton = page.getByRole('button', { name: /Filtros/ });
    await filtersButton.click();

    // Solo nombre: el texto es un SKU, no está en ningún nombre
    await page.getByRole('group', { name: 'Buscar en' }).getByRole('button', { name: 'Nombre' }).click();
    await expect(search).toHaveAttribute('placeholder', 'Buscar solo por nombre…');
    await expect(page.getByText('No hay productos que coincidan con los filtros.')).toBeVisible();

    // Solo SKU + empieza por: deja fuera el que lo tiene en medio
    await page.getByRole('group', { name: 'Buscar en' }).getByRole('button', { name: 'SKU' }).click();
    await page.getByRole('group', { name: 'Coincidencia' }).getByRole('button', { name: 'Empieza por' }).click();
    await expect(search).toHaveAttribute('placeholder', 'Buscar SKU que empiece por…');
    await expect(rowsWith(page, exact.name)).toHaveCount(1);
    await expect(rowsWith(page, prefix.name)).toHaveCount(1);
    await expect(rowsWith(page, inside.name)).toHaveCount(0);

    // Exacta: solo uno
    await page.getByRole('group', { name: 'Coincidencia' }).getByRole('button', { name: 'Exacta' }).click();
    await expect(rowsWith(page, exact.name)).toHaveCount(1);
    await expect(rowsWith(page, prefix.name)).toHaveCount(0);
    await expect(rowsWith(page, inside.name)).toHaveCount(0);
    await expect(filtersButton).toContainText('2');

    // Exacta sin distinguir mayúsculas
    await search.fill(`${stamp}01`.toLowerCase());
    await search.press('Enter');
    await expect(rowsWith(page, exact.name)).toHaveCount(1);

    // Categoría, combinada con «contiene»: de los tres solo el que está en la categoría
    await page.getByRole('group', { name: 'Coincidencia' }).getByRole('button', { name: 'Contiene' }).click();
    await page.getByLabel('Categoría').selectOption({ label: CATEGORY });
    await expect(rowsWith(page, prefix.name)).toHaveCount(1);
    await expect(rowsWith(page, exact.name)).toHaveCount(0);
    await expect(rowsWith(page, inside.name)).toHaveCount(0);

    // «Quitar filtros» vuelve a lo de siempre (el texto del buscador se queda)
    await page.getByRole('button', { name: 'Quitar filtros' }).click();
    await expect(filtersButton).not.toContainText(/\d/);
    await expect(search).toHaveAttribute('placeholder', 'Buscar por nombre, SKU o código de barras…');
    for (const product of [exact, prefix, inside]) await expect(rowsWith(page, product.name)).toHaveCount(1);

    expect([...problems.consoleErrors, ...problems.badResponses]).toEqual([]);
  } finally {
    await deleteProductsMatching(admin, stamp, (name) => name.startsWith('Prenda e2e filtro '));
  }
});
