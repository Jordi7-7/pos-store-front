import React from 'react';
import { ChevronDown, Layers, Package, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { CategoryEntity } from '../../../domain/entities/catalog.entity';
import {
  ProductSearchField,
  ProductSearchFieldLabels,
  ProductSearchMatch,
  ProductSearchMatchLabels,
  ProductType,
  StockStatus,
  StockStatusLabels,
} from '../../../domain/enums';
import { countActiveFilters, DEFAULT_PRODUCT_LIST_FILTERS, type ProductListFilters } from '../../../domain/rules/product-list-filters';

interface ProductFiltersPopoverProps {
  filters: ProductListFilters;
  onFiltersChange: (filters: ProductListFilters) => void;
  categories: CategoryEntity[];
}

interface SegmentOption<T> {
  value: T;
  label: string;
  Icon?: React.ComponentType<{ className?: string }>;
}

const SEARCH_FIELDS: SegmentOption<ProductSearchField>[] = [ProductSearchField.ALL, ProductSearchField.SKU, ProductSearchField.NAME, ProductSearchField.BARCODE].map((value) => ({
  value,
  label: ProductSearchFieldLabels[value],
}));

const SEARCH_MATCHES: SegmentOption<ProductSearchMatch>[] = Object.values(ProductSearchMatch).map((value) => ({ value, label: ProductSearchMatchLabels[value] }));

const TYPES: SegmentOption<ProductType | undefined>[] = [
  { value: undefined, label: 'Todos' },
  { value: ProductType.SIMPLE, label: 'Simples', Icon: Package },
  { value: ProductType.VARIABLE, label: 'Con variantes', Icon: Layers },
];

const MATCH_HINTS: Record<ProductSearchMatch, string> = {
  [ProductSearchMatch.CONTAINS]: '«001» también encuentra 1001 y 0010.',
  [ProductSearchMatch.STARTS_WITH]: '«001» encuentra 001 y 0010, no 1001.',
  [ProductSearchMatch.EXACT]: '«001» encuentra solo 001.',
};

/** Botones de una sola elección (como pestañas pequeñas). */
function Segmented<T>({ label, options, value, onChange }: { label: string; options: SegmentOption<T>[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex h-9 items-center gap-0.5 rounded-lg border border-border-card bg-muted/60 p-0.5">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.label}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`flex h-full flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${active ? 'bg-background text-foreground shadow-2xs' : 'text-neutral hover:text-foreground'}`}
          >
            {option.Icon && <option.Icon className="h-3.5 w-3.5" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function NativeSelect({ label, value, onChange, active, children }: { label: string; value: string; onChange: (value: string) => void; active: boolean; children: React.ReactNode }) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-9 w-full cursor-pointer appearance-none rounded-lg border bg-card pl-3 pr-9 text-sm text-foreground transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${active ? 'border-primary/40 bg-muted/40 font-medium' : 'border-border-card'}`}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

/**
 * Botón «Filtros» del listado de productos con su panel: en qué campo buscar, cómo coincide el texto, categoría, existencias
 * y tipo. Cada cambio se aplica al momento (no hay botón «Aplicar»); el número del botón dice cuántos hay puestos.
 */
export const ProductFiltersPopover: React.FC<ProductFiltersPopoverProps> = ({ filters, onFiltersChange, categories }) => {
  const active = countActiveFilters(filters);
  const set = (patch: Partial<ProductListFilters>) => onFiltersChange({ ...filters, ...patch });

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button type="button" variant="outline" className={`h-9 gap-2 ${active > 0 ? 'border-primary/40 bg-muted/40' : ''}`}>
            <SlidersHorizontal className="h-4 w-4" />
            Filtros
            {active > 0 && <span className="rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">{active}</span>}
          </Button>
        }
      />
      <PopoverContent align="end" className="w-[min(92vw,26rem)] space-y-4 p-4">
        <Section title="Buscar en">
          <Segmented label="Buscar en" options={SEARCH_FIELDS} value={filters.searchField} onChange={(searchField) => set({ searchField })} />
        </Section>

        <Section title="Coincidencia" hint={MATCH_HINTS[filters.searchMatch]}>
          <Segmented label="Coincidencia" options={SEARCH_MATCHES} value={filters.searchMatch} onChange={(searchMatch) => set({ searchMatch })} />
        </Section>

        <Section title="Categoría">
          <NativeSelect label="Categoría" value={filters.categoryId ?? ''} active={Boolean(filters.categoryId)} onChange={(categoryId) => set({ categoryId: categoryId || undefined })}>
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </NativeSelect>
        </Section>

        <Section title="Existencias">
          <NativeSelect
            label="Existencias"
            value={filters.stockStatus ?? ''}
            active={Boolean(filters.stockStatus)}
            onChange={(value) => set({ stockStatus: Object.values(StockStatus).find((status) => status === value) })}
          >
            <option value="">Todas las existencias</option>
            {Object.values(StockStatus).map((status) => (
              <option key={status} value={status}>
                {StockStatusLabels[status]}
              </option>
            ))}
          </NativeSelect>
        </Section>

        <Section title="Tipo de producto">
          <Segmented label="Tipo de producto" options={TYPES} value={filters.productType} onChange={(productType) => set({ productType })} />
        </Section>

        {active > 0 && (
          <div className="flex justify-end border-t border-border pt-3">
            <Button type="button" variant="ghost" size="sm" onClick={() => onFiltersChange(DEFAULT_PRODUCT_LIST_FILTERS)} className="text-xs text-muted-foreground">
              Quitar filtros
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
