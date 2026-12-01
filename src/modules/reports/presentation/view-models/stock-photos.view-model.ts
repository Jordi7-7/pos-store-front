import type { Formatters } from '@/shared/presentation/formatting/formatters';
import type { StockPhotoVariant } from '../../domain/entities/stock-photo.entity';
import { priceRange, stockTable, type StockCard } from '../../domain/rules/stock-cards';
import { PhotoPresenceFilter, StockPhotoFilter } from '../../domain/enums/stock-photo.enums';

/** Las opciones de una variante: «Negro · M». */
export const variantText = (variant: StockPhotoVariant): string => variant.attributes.map((attribute) => attribute.value).join(' · ');

/** Opciones que se escriben bajo el nombre cuando la tarjeta es de una sola variante y no lleva tabla de atributos. */
export function cardOptionsText(card: StockCard): string {
  const [first] = card.variants;
  return first && card.variants.length === 1 && !stockTable(card.variants) ? variantText(first) : '';
}

/** «$20.00» o «$20.00 – $25.00» según las variantes de la tarjeta. */
export function priceText(card: StockCard, fmt: Formatters): string {
  const { min, max } = priceRange(card.variants);
  return min === max ? fmt.money(min) : `${fmt.money(min)} – ${fmt.money(max)}`;
}

/** Línea bajo el nombre: SKU y categoría. */
export const cardSubtitle = (card: StockCard): string => [card.sku, card.categoryName].filter(Boolean).join(' · ');

export function stockFilterText(filter: StockPhotoFilter, lowStockMax: number): string {
  const texts: Record<StockPhotoFilter, string> = {
    [StockPhotoFilter.ALL]: 'Todas las existencias',
    [StockPhotoFilter.AVAILABLE]: 'Con stock',
    [StockPhotoFilter.OUT]: 'Agotados',
    [StockPhotoFilter.LOW]: `Poco stock (${lowStockMax} o menos)`,
  };
  return texts[filter];
}

export interface FiltersSummary {
  branchName: string;
  categoryNames: string[];
  search: string;
  stockFilter: StockPhotoFilter;
  lowStockMax: number;
  photoFilter: PhotoPresenceFilter;
}

const PHOTO_FILTER_TEXTS: Record<PhotoPresenceFilter, string> = {
  [PhotoPresenceFilter.ALL]: '',
  [PhotoPresenceFilter.WITH]: 'Solo con foto',
  [PhotoPresenceFilter.WITHOUT]: 'Solo sin foto',
};

/** Con qué filtros se generó el archivo, para que quien lo reciba sepa qué está viendo. */
export function filtersText(summary: FiltersSummary): string {
  return [
    `Sucursal: ${summary.branchName}`,
    `Categorías: ${summary.categoryNames.length ? summary.categoryNames.join(', ') : 'todas'}`,
    stockFilterText(summary.stockFilter, summary.lowStockMax),
    summary.search ? `Búsqueda: «${summary.search}»` : '',
    PHOTO_FILTER_TEXTS[summary.photoFilter],
  ]
    .filter(Boolean)
    .join(' · ');
}
