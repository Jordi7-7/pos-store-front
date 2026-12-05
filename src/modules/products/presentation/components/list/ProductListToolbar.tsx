import React from 'react';
import { ScanButton } from '@/shared/presentation/components/ScanButton';
import { SearchInput } from '@/shared/presentation/components/SearchInput';
import type { CategoryEntity } from '../../../domain/entities/catalog.entity';
import { ProductSearchField, ProductSearchMatch } from '../../../domain/enums';
import type { ProductListFilters } from '../../../domain/rules/product-list-filters';
import { ProductFiltersPopover } from './ProductFiltersPopover';

interface ProductListToolbarProps {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (event: React.FormEvent) => void;
  /** Un código leído con la cámara: se busca al instante. */
  onScan?: (code: string) => void;
  filters: ProductListFilters;
  onFiltersChange: (filters: ProductListFilters) => void;
  categories: CategoryEntity[];
}

const FIELD_WORDS: Record<ProductSearchField, string> = {
  [ProductSearchField.ALL]: 'nombre, SKU o código de barras',
  [ProductSearchField.SKU]: 'SKU',
  [ProductSearchField.NAME]: 'nombre',
  [ProductSearchField.BARCODE]: 'código de barras',
};

/** El texto gris del buscador dice dónde y cómo se busca, para que se note sin abrir el panel de filtros. */
function placeholderFor({ searchField, searchMatch }: ProductListFilters): string {
  const where = FIELD_WORDS[searchField];
  if (searchMatch === ProductSearchMatch.EXACT) return `Buscar ${where} exacto…`;
  if (searchMatch === ProductSearchMatch.STARTS_WITH) return `Buscar ${where} que empiece por…`;
  return searchField === ProductSearchField.ALL ? `Buscar por ${where}…` : `Buscar solo por ${where}…`;
}

/**
 * Barra de la lista de productos: el buscador, el escáner y el botón «Filtros» (campo, coincidencia, categoría, existencias y
 * tipo). Las acciones que dependen del contexto (limpiar filtros, imprimir lo seleccionado) están en la franja de la tarjeta.
 */
export const ProductListToolbar: React.FC<ProductListToolbarProps> = ({ searchInput, onSearchInputChange, onSearchSubmit, onScan, filters, onFiltersChange, categories }) => (
  <div className="flex flex-wrap items-center gap-3">
    <form onSubmit={onSearchSubmit} className="flex w-full items-center gap-2 sm:w-auto sm:min-w-[320px] sm:max-w-md sm:flex-1">
      <SearchInput value={searchInput} onValueChange={onSearchInputChange} placeholder={placeholderFor(filters)} aria-label="Buscar producto" className="sm:w-full" />
      {onScan && <ScanButton title="Escanear un producto" onDetected={onScan} />}
    </form>
    <ProductFiltersPopover filters={filters} onFiltersChange={onFiltersChange} categories={categories} />
  </div>
);
