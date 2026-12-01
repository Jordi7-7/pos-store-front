import { describe, expect, it } from 'vitest';
import type { StockPhotoProduct, StockPhotoVariant } from '../entities/stock-photo.entity';
import { branchTotals, buildStockCards, PRINT_CAPACITY, printPages, priceRange, stockMatrix, stockTable } from './stock-cards';

const option = (name: string, value: string, sortOrder = 0) => ({ name, value, sortOrder });
const variant = (sku: string, quantity: number, extra: Partial<StockPhotoVariant> = {}): StockPhotoVariant => ({
  variantId: sku,
  sku,
  attributes: [],
  quantity,
  salePrice: 10,
  photo: null,
  branches: [],
  ...extra,
});
const dressed = (color: string, size: string, sizeOrder: number, quantity: number, photoId = color) =>
  variant(`${color}-${size}`, quantity, { attributes: [option('Color', color), option('Talla', size, sizeOrder)], photo: { id: photoId, url: `${photoId}.jpg` } });
const product = (variants: StockPhotoVariant[]): StockPhotoProduct => ({ productId: 'p1', name: 'Polo', baseSku: 'POL', categoryName: 'Polos', variants });

describe('buildStockCards', () => {
  const variants = [dressed('Negro', 'S', 1, 4), dressed('Negro', 'M', 2, 7), dressed('Blanco', 'S', 1, 2)];

  it('juntas: una tarjeta por cada foto distinta del producto', () => {
    const cards = buildStockCards([product(variants)], 'grouped');
    expect(cards.map((card) => [card.photo?.id, card.totalQuantity, card.sku])).toEqual([
      ['Negro', 11, 'POL'],
      ['Blanco', 2, 'Blanco-S'],
    ]);
  });

  it('juntas: si todas comparten foto, el producto va en una sola', () => {
    const shared = variants.map((item) => ({ ...item, photo: { id: 'una', url: 'una.jpg' } }));
    expect(buildStockCards([product(shared)], 'grouped')).toHaveLength(1);
  });

  it('separadas: una por variante con su SKU y su cantidad', () => {
    const cards = buildStockCards([product(variants)], 'separate');
    expect(cards.map((card) => [card.sku, card.totalQuantity])).toEqual([
      ['Negro-S', 4],
      ['Negro-M', 7],
      ['Blanco-S', 2],
    ]);
  });

  it('suma cantidades decimales sin restos de coma flotante', () => {
    expect(buildStockCards([product([variant('A', 0.1), variant('B', 0.2)])], 'grouped')[0]?.totalQuantity).toBe(0.3);
  });
});

describe('stockMatrix', () => {
  it('pone las tallas en columnas, en el orden de la opción, y marca lo que no existe', () => {
    const matrix = stockMatrix([dressed('Negro', 'L', 3, 0), dressed('Negro', 'S', 1, 4), dressed('Blanco', 'M', 2, 3)]);
    expect(matrix).toEqual({
      rowName: 'Color',
      columns: ['S', 'M', 'L'],
      rows: [
        { label: 'Blanco', cells: [null, 3, null] },
        { label: 'Negro', cells: [4, null, 0] },
      ],
    });
  });

  it('con la talla como primera opción también va en columnas', () => {
    const make = (size: string, color: string) => variant(`${size}${color}`, 1, { attributes: [option('Talla', size), option('Color', color)] });
    expect(stockMatrix([make('S', 'Rojo'), make('M', 'Rojo')])?.rowName).toBe('Color');
  });

  it('no arma tabla con una sola opción, una sola variante o combinaciones repetidas', () => {
    const sized = (sku: string, size: string) => variant(sku, 1, { attributes: [option('Talla', size)] });
    expect(stockMatrix([sized('a', 'S'), sized('b', 'M')])).toBeNull();
    expect(stockMatrix([dressed('Negro', 'S', 1, 4)])).toBeNull();
    expect(stockMatrix([dressed('Negro', 'S', 1, 4), dressed('Negro', 'S', 1, 2)])).toBeNull();
  });
});

describe('stockTable', () => {
  const set = (sku: string, zipper: string, bottom: string, top: string, quantity: number) =>
    variant(sku, quantity, { attributes: [option('Color de cierre', zipper), option('Pieza de abajo', bottom), option('Pieza de arriba', top)] });

  it('con tres atributos pone una columna por atributo y una fila por variante', () => {
    expect(stockTable([set('1', 'Dorado', 'Negro', 'Rojo', 2), set('2', 'Plateado', 'Blanco', 'Negro', 0)])).toEqual({
      columns: ['Color de cierre', 'Pieza de abajo', 'Pieza de arriba'],
      rows: [
        { variantId: '1', values: ['Dorado', 'Negro', 'Rojo'], quantity: 2 },
        { variantId: '2', values: ['Plateado', 'Blanco', 'Negro'], quantity: 0 },
      ],
    });
  });

  it('también con una sola variante, para saber qué es cada valor', () => {
    expect(stockTable([set('1', 'Dorado', 'Negro', 'Rojo', 2)])?.rows).toHaveLength(1);
  });

  it('si a una variante le falta un atributo, su celda queda vacía y los valores no se corren', () => {
    const short = variant('3', 1, { attributes: [option('Pieza de arriba', 'Azul')] });
    expect(stockTable([set('1', 'Dorado', 'Negro', 'Rojo', 2), short])?.rows[1]?.values).toEqual(['', '', 'Azul']);
  });

  it('con uno o dos atributos no se usa', () => {
    expect(stockTable([dressed('Negro', 'S', 1, 4), dressed('Negro', 'M', 2, 1)])).toBeNull();
    expect(stockTable([variant('unica', 1)])).toBeNull();
  });

  it('en el PDF, con textos largos entran menos filas por tarjeta', () => {
    const names = ['Color de cierre', 'Material principal de la prenda', 'Pieza de abajo', 'Pieza de arriba', 'Temporada'];
    const long = Array.from({ length: 5 }, (_, index) =>
      variant(`${index}`, 1, { attributes: names.map((name) => option(name, name.startsWith('Material') ? 'Algodón peinado orgánico' : 'Verde esmeralda')) }),
    );
    const shown = (perPage: 4 | 9) => printPages(buildStockCards([product(long)], 'grouped'), perPage).flat().map((part) => part.shown.length);

    expect(shown(4)).toEqual([2, 2, 1]);
    expect(shown(9)).toEqual([1, 1, 1, 1, 1]);
  });

  it('en el PDF se reparte por filas sin perder ninguna', () => {
    const many = Array.from({ length: 10 }, (_, index) => set(`${index}`, 'Dorado', `A${index}`, 'Rojo', 1));
    const parts = printPages(buildStockCards([product(many)], 'grouped'), 9).flat();
    expect(parts.map((part) => part.shown.length)).toEqual([4, 4, 2]);
  });
});

describe('branchTotals y priceRange', () => {
  const branches = [
    { id: 'a', name: 'Centro' },
    { id: 'b', name: 'Norte' },
  ];
  const stocked = [variant('1', 5, { branches: [{ branchId: 'a', quantity: 5 }] }), variant('2', 3, { branches: [{ branchId: 'a', quantity: 1 }, { branchId: 'b', quantity: 2 }] })];

  it('suma por sucursal, con cero donde no hay', () => {
    expect(branchTotals(stocked, branches)).toEqual([
      { name: 'Centro', quantity: 6 },
      { name: 'Norte', quantity: 2 },
    ]);
  });

  it('con una sola sucursal no se detalla', () => {
    expect(branchTotals(stocked, branches.slice(0, 1))).toEqual([]);
  });

  it('da el precio menor y el mayor', () => {
    expect(priceRange([variant('1', 0, { salePrice: 25 }), variant('2', 0, { salePrice: 20 })])).toEqual({ min: 20, max: 25 });
  });
});

describe('printPages', () => {
  const simple = (index: number) => product([variant(`S${index}`, 1)]);

  it('reparte las tarjetas de 4 en 4 o de 9 en 9', () => {
    const cards = buildStockCards(Array.from({ length: 10 }, (_, index) => simple(index)), 'separate');
    expect(printPages(cards, 4).map((page) => page.length)).toEqual([4, 4, 2]);
    expect(printPages(cards, 9).map((page) => page.length)).toEqual([9, 1]);
  });

  it('una tabla con más filas de las que caben se parte sin perder variantes', () => {
    const colors = Array.from({ length: 8 }, (_, index) => `C${index}`);
    const many = colors.flatMap((color) => [dressed(color, 'S', 1, 1, 'misma'), dressed(color, 'M', 2, 1, 'misma')]);
    const parts = printPages(buildStockCards([product(many)], 'grouped'), 4).flat();

    expect(parts).toHaveLength(Math.ceil(colors.length / PRINT_CAPACITY[4].matrixRows));
    expect(parts.map((part) => part.part)).toEqual([{ number: 1, of: 2 }, { number: 2, of: 2 }]);
    expect(parts.flatMap((part) => part.shown.map((item) => item.sku)).sort()).toEqual(many.map((item) => item.sku).sort());
    // El total, el precio y las sucursales de cada parte son los de la tarjeta entera
    expect(parts.map((part) => [part.totalQuantity, part.variants.length])).toEqual([[16, 16], [16, 16]]);
  });

  it('una lista larga también se parte', () => {
    const sizes = Array.from({ length: 20 }, (_, index) => variant(`T${index}`, 1, { attributes: [option('Talla', `${index}`, index)] }));
    expect(printPages(buildStockCards([product(sizes)], 'grouped'), 9).flat().map((part) => part.shown.length)).toEqual([8, 8, 4]);
  });
});
