import { describe, expect, it } from 'vitest';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import type { StockPhotoPage } from '../../domain/entities/stock-photo.entity';
import { PhotoPresenceFilter, StockPhotoFilter } from '../../domain/enums/stock-photo.enums';
import { stockPhotosPrintHtml, stockPhotosSheet } from './stock-photos.export';
import { filtersText } from './stock-photos.view-model';

const fmt = createFormatters({ currencyCode: 'USD', locale: 'en-US', timezone: 'America/Guayaquil' });
const photo = { id: 'f1', url: 'https://cdn.example/f1.jpg' };
const report: StockPhotoPage = {
  data: [
    {
      productId: 'p',
      name: 'Polo <script>',
      baseSku: 'POL',
      categoryName: 'Polos',
      variants: [
        { variantId: '1', sku: 'POL-S', attributes: [{ name: 'Talla', value: 'S', sortOrder: 1 }], quantity: 4, salePrice: 25, photo, branches: [{ branchId: 'a', quantity: 3 }, { branchId: 'b', quantity: 1 }] },
        { variantId: '2', sku: 'POL-M', attributes: [{ name: 'Talla', value: 'M', sortOrder: 2 }], quantity: 0, salePrice: 25, photo: null, branches: [] },
      ],
    },
  ],
  meta: { total: 1, page: 1, limit: 1, totalPages: 1, totalVariants: 2, totalQuantity: 4, branches: [{ id: 'a', name: 'Centro' }, { id: 'b', name: 'Norte' }] },
};
const context = { tenantName: 'Mi tienda', printedOn: '30/11/2026', filtersText: 'Sucursal: todas', showPrice: false };

describe('stockPhotosPrintHtml', () => {
  const html = (showPrice: boolean) => stockPhotosPrintHtml(report, (id) => `data:${id}`, fmt, { ...context, showPrice, perPage: 4, mode: 'grouped' });

  it('escapa los datos, usa la foto preparada y marca la que falta', () => {
    expect(html(false)).toContain('Polo &lt;script&gt;');
    expect(html(false)).not.toContain('<script>');
    expect(html(false)).toContain('src="data:f1"');
    expect(html(false)).toContain('Sin foto');
    expect(html(false)).toContain('Centro: 3 · Norte: 1');
  });

  it('una tarjeta repartida dice qué parte es y sus sucursales suman lo mismo que su total', () => {
    const sizes = Array.from({ length: 20 }, (_, index) => ({
      variantId: `${index}`,
      sku: `T-${index}`,
      attributes: [{ name: 'Talla', value: `${index}`, sortOrder: index }],
      quantity: 2,
      salePrice: 10,
      photo,
      branches: [{ branchId: 'a', quantity: 1 }, { branchId: 'b', quantity: 1 }],
    }));
    const long = { ...report, data: [{ productId: 'l', name: 'Jean', baseSku: null, categoryName: null, variants: sizes }] };
    const result = stockPhotosPrintHtml(long, () => 'x', fmt, { ...context, perPage: 4, mode: 'grouped' });

    expect(result).toContain('parte 1 de 2');
    expect(result).toContain('parte 2 de 2');
    expect(result.match(/Total: 40/g)).toHaveLength(2);
    expect(result.match(/Centro: 20 · Norte: 20/g)).toHaveLength(2);
  });

  it('con tres atributos imprime una tabla con el nombre de cada uno', () => {
    const attributes = [
      { name: 'Color de cierre', value: 'Dorado', sortOrder: 1 },
      { name: 'Pieza de abajo', value: 'Negro', sortOrder: 1 },
      { name: 'Pieza de arriba', value: 'Rojo <x>', sortOrder: 1 },
    ];
    const set = { variantId: '9', sku: 'SET-1', attributes, quantity: 2, salePrice: 10, photo, branches: [] };
    const result = stockPhotosPrintHtml({ ...report, data: [{ productId: 's', name: 'Conjunto', baseSku: 'SET', categoryName: null, variants: [set] }] }, () => 'x', fmt, { ...context, perPage: 4, mode: 'grouped' });

    expect(result).toContain('<th>Color de cierre</th><th>Pieza de abajo</th><th>Pieza de arriba</th><th class="qty">Cant.</th>');
    expect(result).toContain('<td>Dorado</td><td>Negro</td><td>Rojo &lt;x&gt;</td>');
    // Los valores ya no se repiten sueltos bajo el nombre
    expect(result).not.toContain('Dorado · Negro');
  });

  it('el precio solo aparece si se pide', () => {
    expect(html(false)).not.toContain('$25.00');
    expect(html(true)).toContain('$25.00');
  });
});

describe('stockPhotosSheet', () => {
  const photos = new Map([['f1', { dataUrl: 'data:image/jpeg;base64,AA==', width: 1, height: 1 }]]);

  it('una fila por variante con las cantidades por sucursal, sin precio ni costo', () => {
    const sheet = stockPhotosSheet(report, photos, context);
    expect(sheet.columns.map((column) => column.header)).toEqual(['Producto', 'Talla', 'SKU', 'Categoría', 'Centro', 'Norte', 'Cantidad total']);
    expect(sheet.rows.map((row) => row.values.slice(1))).toEqual([
      ['S', 'POL-S', 'Polos', 3, 1, 4],
      ['M', 'POL-M', 'Polos', 0, 0, 0],
    ]);
    expect(sheet.rows.map((row) => row.photoKey)).toEqual(['f1', null]);
  });

  it('cada atributo va en su columna; la celda queda vacía si el producto no lo tiene', () => {
    const cap = { variantId: '3', sku: 'GOR', attributes: [{ name: 'Color de cierre', value: 'Dorado', sortOrder: 1 }], quantity: 2, salePrice: 5, photo: null, branches: [] };
    const sheet = stockPhotosSheet({ ...report, data: [...report.data, { productId: 'g', name: 'Gorra', baseSku: null, categoryName: null, variants: [cap] }] }, photos, context);

    expect(sheet.columns.slice(0, 4).map((column) => column.header)).toEqual(['Producto', 'Color de cierre', 'Talla', 'SKU']);
    expect(sheet.rows.map((row) => row.values.slice(1, 3))).toEqual([['', 'S'], ['', 'M'], ['Dorado', '']]);
  });

  it('con la casilla marcada añade el precio de venta', () => {
    const sheet = stockPhotosSheet(report, photos, { ...context, showPrice: true });
    expect(sheet.columns.at(-1)).toMatchObject({ header: 'Precio de venta', format: 'money' });
    expect(sheet.rows[0]?.values.at(-1)).toBe(25);
  });
});

describe('filtersText', () => {
  it('resume los filtros del archivo', () => {
    expect(filtersText({ branchName: 'Centro', categoryNames: ['Polos', 'Jeans'], search: 'azul', stockFilter: StockPhotoFilter.LOW, lowStockMax: 2, photoFilter: PhotoPresenceFilter.WITH })).toBe(
      'Sucursal: Centro · Categorías: Polos, Jeans · Poco stock (2 o menos) · Búsqueda: «azul» · Solo con foto',
    );
  });
});
