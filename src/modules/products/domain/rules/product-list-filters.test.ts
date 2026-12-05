import { describe, expect, it } from 'vitest';
import { ProductSearchField, ProductSearchMatch, ProductType, StockStatus } from '../enums';
import { countActiveFilters, DEFAULT_PRODUCT_LIST_FILTERS, filtersForScannedCode } from './product-list-filters';

describe('filtros del listado de productos', () => {
  it('sin filtros no cuenta ninguno', () => {
    expect(countActiveFilters(DEFAULT_PRODUCT_LIST_FILTERS)).toBe(0);
  });

  it('cuenta cada filtro que se aparta del valor por defecto', () => {
    expect(countActiveFilters({ ...DEFAULT_PRODUCT_LIST_FILTERS, searchField: ProductSearchField.SKU })).toBe(1);
    expect(
      countActiveFilters({
        searchField: ProductSearchField.SKU,
        searchMatch: ProductSearchMatch.EXACT,
        categoryId: 'cat-1',
        productType: ProductType.SIMPLE,
        stockStatus: StockStatus.NEGATIVE,
      }),
    ).toBe(5);
  });

  it('al escanear, «solo nombre» pasa a «todo» y lo demás se respeta', () => {
    const byName = { ...DEFAULT_PRODUCT_LIST_FILTERS, searchField: ProductSearchField.NAME, categoryId: 'cat-1' };
    expect(filtersForScannedCode(byName)).toEqual({ ...byName, searchField: ProductSearchField.ALL });
  });

  it('al escanear con otro campo no cambia nada', () => {
    const bySku = { ...DEFAULT_PRODUCT_LIST_FILTERS, searchField: ProductSearchField.SKU };
    expect(filtersForScannedCode(bySku)).toBe(bySku);
  });
});
