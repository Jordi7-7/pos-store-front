import { ProductSearchField, ProductSearchMatch, type ProductType, type StockStatus } from '../enums';

/** Filtros del listado de productos (el texto del buscador va aparte: se aplica con retraso mientras se escribe). */
export interface ProductListFilters {
  /** En qué campo se busca el texto. */
  searchField: ProductSearchField;
  /** Cómo coincide el texto con el campo. */
  searchMatch: ProductSearchMatch;
  categoryId?: string;
  productType?: ProductType;
  stockStatus?: StockStatus;
}

/** Sin filtros: busca en todo, por contenido, en cualquier categoría, tipo y existencia. */
export const DEFAULT_PRODUCT_LIST_FILTERS: ProductListFilters = {
  searchField: ProductSearchField.ALL,
  searchMatch: ProductSearchMatch.CONTAINS,
};

/** Cuántos filtros se apartan de los valores por defecto (para el número del botón «Filtros»). */
export function countActiveFilters(filters: ProductListFilters): number {
  return [
    filters.searchField !== ProductSearchField.ALL,
    filters.searchMatch !== ProductSearchMatch.CONTAINS,
    Boolean(filters.categoryId),
    Boolean(filters.productType),
    Boolean(filters.stockStatus),
  ].filter(Boolean).length;
}

/**
 * Lo escaneado es un código: si se buscaba solo en el nombre no lo encontraría, así que pasa a buscar en todo.
 * El resto de filtros se respeta.
 */
export function filtersForScannedCode(filters: ProductListFilters): ProductListFilters {
  return filters.searchField === ProductSearchField.NAME ? { ...filters, searchField: ProductSearchField.ALL } : filters;
}
