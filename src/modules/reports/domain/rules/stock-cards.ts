import { roundQuantity } from '@/shared/domain/rules/quantity';
import type { PhotosPerPage, StockCardMode } from '../enums/stock-photo.enums';
import type { StockPhoto, StockPhotoBranch, StockPhotoProduct, StockPhotoVariant } from '../entities/stock-photo.entity';

export interface StockCard {
  key: string;
  productName: string;
  categoryName: string | null;
  /** SKU de la variante si la tarjeta es de una sola; si no, el SKU base del producto. */
  sku: string | null;
  photo: StockPhoto | null;
  variants: StockPhotoVariant[];
  totalQuantity: number;
}

export const totalQuantity = (variants: StockPhotoVariant[]): number => variants.reduce((sum, variant) => roundQuantity(sum + variant.quantity), 0);

function toCard(product: StockPhotoProduct, variants: StockPhotoVariant[], key: string): StockCard {
  const single = variants.length === 1 ? variants[0] : null;
  return {
    key,
    productName: product.name,
    categoryName: product.categoryName,
    sku: single ? single.sku : product.baseSku,
    photo: variants[0]?.photo ?? null,
    variants,
    totalQuantity: totalQuantity(variants),
  };
}

/**
 * Tarjetas del reporte. Juntas: las variantes de un producto que comparten foto van en la misma (así cada color con su
 * foto queda en su tarjeta). Separadas: una por variante.
 */
export function buildStockCards(products: StockPhotoProduct[], mode: StockCardMode): StockCard[] {
  return products.flatMap((product) => {
    if (mode === 'separate') return product.variants.map((variant) => toCard(product, [variant], variant.variantId));
    const byPhoto = new Map<string, StockPhotoVariant[]>();
    for (const variant of product.variants) {
      const photoKey = variant.photo?.id ?? 'sin-foto';
      byPhoto.set(photoKey, [...(byPhoto.get(photoKey) ?? []), variant]);
    }
    return [...byPhoto].map(([photoKey, variants]) => toCard(product, variants, `${product.productId}:${photoKey}`));
  });
}

export interface StockMatrix {
  rowName: string;
  columns: string[];
  /** `null` = esa combinación no está en la tarjeta. */
  rows: Array<{ label: string; cells: Array<number | null> }>;
}

const SIZE_ATTRIBUTE = /talla|size|n[uú]mero/i;

/** El valor de la opción que ocupa esa posición en la variante. */
const optionValue = (variant: StockPhotoVariant, index: number): string => variant.attributes[index]?.value ?? '';

/**
 * Tabla de dos opciones (p. ej. colores en filas y tallas en columnas). Devuelve `null` si las variantes no tienen las
 * mismas dos opciones: entonces se muestran como lista.
 */
export function stockMatrix(variants: StockPhotoVariant[]): StockMatrix | null {
  const [first] = variants;
  if (!first || variants.length < 2) return null;
  const [firstName, secondName, ...others] = first.attributes.map((attribute) => attribute.name);
  if (firstName === undefined || secondName === undefined || others.length > 0) return null;
  const names = [firstName, secondName];
  const sameOptions = variants.every((variant) => variant.attributes.length === 2 && variant.attributes.every((attribute, index) => attribute.name === names[index]));
  if (!sameOptions) return null;

  // La talla va en columnas; si ninguna opción lo parece, la segunda
  const columnIndex = SIZE_ATTRIBUTE.test(firstName) ? 0 : 1;
  const rowIndex = 1 - columnIndex;
  const ordered = (index: number): string[] => {
    const order = new Map(variants.map((variant) => [optionValue(variant, index), variant.attributes[index]?.sortOrder ?? 0]));
    return [...order].sort(([a, left], [b, right]) => left - right || a.localeCompare(b)).map(([value]) => value);
  };
  const columns = ordered(columnIndex);
  const cells = new Map<string, number>();
  for (const variant of variants) {
    const key = JSON.stringify([optionValue(variant, rowIndex), optionValue(variant, columnIndex)]);
    if (cells.has(key)) return null;
    cells.set(key, variant.quantity);
  }
  return {
    rowName: columnIndex === 0 ? secondName : firstName,
    columns,
    rows: ordered(rowIndex).map((label) => ({ label, cells: columns.map((column) => cells.get(JSON.stringify([label, column])) ?? null) })),
  };
}

export interface StockTable {
  /** Nombres de los atributos, en orden alfabético. */
  columns: string[];
  /** Una por variante; `''` si no tiene ese atributo. */
  rows: Array<{ variantId: string; values: string[]; quantity: number }>;
}

/** Nombres de todos los atributos que aparecen en las variantes, en orden alfabético. */
export const attributeNames = (variants: StockPhotoVariant[]): string[] =>
  [...new Set(variants.flatMap((variant) => variant.attributes.map((attribute) => attribute.name)))].sort((a, b) => a.localeCompare(b));

export const attributeValue = (variant: StockPhotoVariant, name: string): string => variant.attributes.find((attribute) => attribute.name === name)?.value ?? '';

/**
 * Tabla con una columna por atributo, para tres o más: así se sabe qué es cada valor (p. ej. la pieza de arriba y la de
 * abajo). Con uno o dos devuelve `null`.
 */
export function stockTable(variants: StockPhotoVariant[]): StockTable | null {
  const columns = attributeNames(variants);
  if (columns.length < 3) return null;
  return {
    columns,
    rows: variants.map((variant) => ({ variantId: variant.variantId, values: columns.map((name) => attributeValue(variant, name)), quantity: variant.quantity })),
  };
}

/** Existencias de la tarjeta por sucursal; vacío si la tienda tiene una sola o se consulta una. */
export function branchTotals(variants: StockPhotoVariant[], branches: StockPhotoBranch[]): Array<{ name: string; quantity: number }> {
  if (branches.length < 2) return [];
  return branches.map((branch) => ({
    name: branch.name,
    quantity: variants.reduce((sum, variant) => roundQuantity(sum + (variant.branches.find((item) => item.branchId === branch.id)?.quantity ?? 0)), 0),
  }));
}

/** Rango de precios de venta de la tarjeta. */
export function priceRange(variants: StockPhotoVariant[]): { min: number; max: number } {
  const prices = variants.map((variant) => variant.salePrice);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Cuánto cabe bajo la foto en una tarjeta impresa: filas de cada tipo de tabla o variantes en lista. */
export const PRINT_CAPACITY: Record<PhotosPerPage, { tableRows: number; tableLines: number; tableChars: number; matrixRows: number; listItems: number }> = {
  4: { tableRows: 6, tableLines: 10, tableChars: 50, matrixRows: 6, listItems: 18 },
  9: { tableRows: 4, tableLines: 7, tableChars: 42, matrixRows: 3, listItems: 8 },
};

export interface PrintCard extends StockCard {
  /** Las variantes cuyas cantidades salen en esta parte; `variants` y el total siguen siendo los de la tarjeta entera. */
  shown: StockPhotoVariant[];
  /** Cuando una tarjeta no cabe entera se reparte en varias, cada una con su foto. */
  part: { number: number; of: number } | null;
}

const chunk = <T>(items: T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));

/** Cuántos renglones ocupa un texto en una columna de `width` caracteres, partiendo por palabras. */
function wrappedLines(text: string, width: number): number {
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/)) {
    const needed = used === 0 ? word.length : used + 1 + word.length;
    if (needed <= width) {
      used = needed;
      continue;
    }
    if (used > 0) lines += 1;
    lines += Math.ceil(word.length / width) - 1;
    used = word.length % width || width;
  }
  return lines;
}

/**
 * Reparte las filas de la tabla de atributos según los renglones que ocupan: con muchos atributos o valores largos entran
 * menos, para que la foto no desaparezca. Cada parte lleva al menos una fila.
 */
function splitTable(table: StockTable, variants: StockPhotoVariant[], perPage: PhotosPerPage): StockPhotoVariant[][] {
  const capacity = PRINT_CAPACITY[perPage];
  const width = Math.max(1, Math.floor(capacity.tableChars / table.columns.length));
  const linesOf = (texts: string[]) => Math.max(...texts.map((text) => wrappedLines(text, width)));
  const available = capacity.tableLines - linesOf(table.columns);

  const groups: StockPhotoVariant[][] = [];
  let used = 0;
  variants.forEach((variant, index) => {
    const lines = linesOf(table.rows[index]?.values ?? ['']);
    const group = groups.at(-1);
    if (!group || group.length >= capacity.tableRows || used + lines > available) {
      groups.push([variant]);
      used = lines;
    } else {
      group.push(variant);
      used += lines;
    }
  });
  return groups;
}

function splitVariants(variants: StockPhotoVariant[], perPage: PhotosPerPage): StockPhotoVariant[][] {
  const capacity = PRINT_CAPACITY[perPage];
  const table = stockTable(variants);
  if (table) return splitTable(table, variants, perPage);
  const matrix = stockMatrix(variants);
  if (!matrix) return chunk(variants, capacity.listItems);
  const rowIndex = variants[0]?.attributes.findIndex((attribute) => attribute.name === matrix.rowName) ?? 0;
  return chunk(matrix.rows, capacity.matrixRows).map((rows) => {
    const labels = new Set(rows.map((row) => row.label));
    return variants.filter((variant) => labels.has(optionValue(variant, rowIndex)));
  });
}

/** Tarjetas agrupadas en hojas, repartiendo las que no caben para que nunca se corte una cantidad. */
export function printPages(cards: StockCard[], perPage: PhotosPerPage): PrintCard[][] {
  const parts = cards.flatMap((card) => {
    const groups = splitVariants(card.variants, perPage);
    return groups.map((shown, index): PrintCard => ({
      ...card,
      key: `${card.key}:${index}`,
      shown,
      part: groups.length > 1 ? { number: index + 1, of: groups.length } : null,
    }));
  });
  return chunk(parts, perPage);
}
