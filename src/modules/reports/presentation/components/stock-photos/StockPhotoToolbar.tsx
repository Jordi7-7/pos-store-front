import React from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SearchInput } from '@/shared/presentation/components/SearchInput';
import { PhotoPresenceFilter, StockPhotoFilter, type PhotosPerPage, type StockCardMode } from '../../../domain/enums/stock-photo.enums';
import type { StockPhotoFiltersState } from '../../hooks/useStockPhotoFilters';
import { CategoryFilter } from './CategoryFilter';

const STOCK_OPTIONS = [
  { value: StockPhotoFilter.ALL, label: 'Todas las existencias' },
  { value: StockPhotoFilter.AVAILABLE, label: 'Con stock' },
  { value: StockPhotoFilter.OUT, label: 'Agotados' },
  { value: StockPhotoFilter.LOW, label: 'Poco stock' },
];
const PHOTO_OPTIONS = [
  { value: PhotoPresenceFilter.ALL, label: 'Con y sin foto' },
  { value: PhotoPresenceFilter.WITH, label: 'Solo con foto' },
  { value: PhotoPresenceFilter.WITHOUT, label: 'Solo sin foto' },
];
const MODE_OPTIONS: Array<{ value: StockCardMode; label: string }> = [
  { value: 'grouped', label: 'Variantes juntas' },
  { value: 'separate', label: 'Variantes separadas' },
];
const PER_PAGE_OPTIONS = [
  { value: '4', label: 'PDF: 4 por hoja' },
  { value: '9', label: 'PDF: 9 por hoja' },
];

interface OptionSelectProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}

function OptionSelect<T extends string>({ id, label, value, options, onChange }: OptionSelectProps<T>) {
  return (
    <Select items={options} value={value} onValueChange={(next) => next && onChange(next as T)}>
      <SelectTrigger id={id} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start">
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

const Check: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void }> = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center gap-2 text-sm text-secondary">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 cursor-pointer accent-primary" />
    {label}
  </label>
);

export interface StockPhotoViewOptions {
  mode: StockCardMode;
  perPage: PhotosPerPage;
  showPrice: boolean;
}

interface StockPhotoToolbarProps {
  categories: Array<{ id: string; name: string }>;
  state: StockPhotoFiltersState;
  view: StockPhotoViewOptions;
  onViewChange: (view: StockPhotoViewOptions) => void;
}

/** Arriba, qué productos entran; abajo, cómo se ven y cómo salen en el archivo. */
export const StockPhotoToolbar: React.FC<StockPhotoToolbarProps> = ({ categories, state, view, onViewChange }) => (
  <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput value={state.term} onValueChange={state.setTerm} placeholder="Buscar por nombre o SKU" />
      <CategoryFilter categories={categories} selected={state.categoryIds} onChange={state.setCategoryIds} />
      <OptionSelect id="stock-photos-stock" label="Existencias" value={state.stockFilter} options={STOCK_OPTIONS} onChange={state.setStockFilter} />
      {state.stockFilter === StockPhotoFilter.LOW && (
        <label className="flex items-center gap-2 text-sm text-secondary">
          Hasta
          <Input
            type="number"
            min={0}
            step={1}
            className="w-20"
            value={state.lowStockMax}
            onChange={(event) => state.setLowStockMax(Math.min(100000, Math.max(0, Math.trunc(Number(event.target.value) || 0))))}
          />
          unidades
        </label>
      )}
      <OptionSelect id="stock-photos-photo" label="Foto" value={state.photoFilter} options={PHOTO_OPTIONS} onChange={state.setPhotoFilter} />
    </div>
    <div className="flex flex-wrap items-center gap-3 border-t border-border-card pt-3">
      <OptionSelect id="stock-photos-mode" label="Variantes" value={view.mode} options={MODE_OPTIONS} onChange={(mode) => onViewChange({ ...view, mode })} />
      <OptionSelect
        id="stock-photos-per-page"
        label="Fotos por hoja del PDF"
        value={String(view.perPage)}
        options={PER_PAGE_OPTIONS}
        onChange={(perPage) => onViewChange({ ...view, perPage: perPage === '9' ? 9 : 4 })}
      />
      <Check label="Mostrar precio de venta" checked={view.showPrice} onChange={(showPrice) => onViewChange({ ...view, showPrice })} />
    </div>
  </div>
);
