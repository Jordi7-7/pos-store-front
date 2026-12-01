import { escapeHtml } from '@/shared/domain/rules/escape-html';
import type { Formatters } from '@/shared/presentation/formatting/formatters';
import type { PhotoSheet, PhotoSheetColumn, ResizedPhoto } from '../../application/ports/photo-export';
import type { StockPhotoPage } from '../../domain/entities/stock-photo.entity';
import type { PhotosPerPage, StockCardMode } from '../../domain/enums/stock-photo.enums';
import { attributeNames, attributeValue, branchTotals, buildStockCards, printPages, stockMatrix, stockTable, type PrintCard } from '../../domain/rules/stock-cards';
import { cardOptionsText, cardSubtitle, priceText, variantText } from './stock-photos.view-model';

export interface StockPhotosExportContext {
  tenantName: string;
  printedOn: string;
  filtersText: string;
  showPrice: boolean;
}

export interface StockPhotosPrintOptions extends StockPhotosExportContext {
  perPage: PhotosPerPage;
  mode: StockCardMode;
}

/** Medidas que caben en A4 y en carta: la foto ocupa lo que dejan libre los datos, así las cantidades nunca se cortan. */
const printStyles = (perPage: PhotosPerPage): string => {
  const large = perPage === 4;
  return `
  @page { margin: 8mm; size: portrait; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { break-after: page; }
  .sheet:last-child { break-after: auto; }
  header { height: 13mm; overflow: hidden; font-size: 8.5pt; }
  header h1 { font-size: 11pt; text-transform: uppercase; }
  header .page { float: right; text-align: right; }
  .grid { display: grid; grid-template-columns: repeat(${large ? 2 : 3}, 1fr); grid-auto-rows: ${large ? '121mm' : '80mm'}; gap: ${large ? '3mm' : '2mm'}; }
  .card { display: flex; flex-direction: column; overflow: hidden; border: 0.3mm solid #bbb; border-radius: 2mm; padding: ${large ? '2.5mm' : '1.5mm'}; font-size: ${large ? '9pt' : '7pt'}; line-height: 1.25; }
  .photo { position: relative; flex: 1 1 0; min-height: 0; margin-bottom: 1.5mm; }
  .photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
  .no-photo { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: #f1f1f1; color: #666; }
  h2 { font-size: ${large ? '11pt' : '8pt'}; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .sub { color: #444; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-top: 1mm; }
  th, td { border: 0.2mm solid #ccc; text-align: center; padding: 0.3mm; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  th:first-child, td:first-child { text-align: left; width: 28%; }
  .detail th, .detail td, .detail th:first-child, .detail td:first-child { width: auto; text-align: left; white-space: normal; overflow-wrap: anywhere; padding: 0.3mm 0.8mm; vertical-align: middle; }
  .detail th.qty, .detail td.qty { width: ${large ? '12mm' : '8.5mm'}; text-align: center; overflow-wrap: normal; }
  .detail.wide { font-size: ${large ? '8pt' : '6.5pt'}; line-height: 1.15; }
  .list { display: flex; flex-wrap: wrap; gap: 0.8mm; margin-top: 1mm; }
  .chip { border: 0.2mm solid #ccc; border-radius: 1mm; padding: 0.2mm 1.2mm; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .zero { color: #b00020; }
  .total { display: flex; justify-content: space-between; align-items: baseline; margin-top: 1mm; font-weight: bold; font-size: ${large ? '11pt' : '8pt'}; }
  .branches { color: #444; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;
};

const quantityHtml = (quantity: number): string => (quantity <= 0 ? `<b class="zero">${quantity}</b>` : `<b>${quantity}</b>`);

function quantitiesHtml(card: PrintCard): string {
  // Las columnas son las de la tarjeta entera: una parte puede no tener todos los atributos
  if (stockTable(card.variants)) {
    const columns = attributeNames(card.variants);
    const head = columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('');
    const rows = card.shown
      .map((variant) => `<tr>${columns.map((column) => `<td>${escapeHtml(attributeValue(variant, column) || '–')}</td>`).join('')}<td class="qty">${quantityHtml(variant.quantity)}</td></tr>`)
      .join('');
    return `<table class="detail${columns.length > 3 ? ' wide' : ''}"><thead><tr>${head}<th class="qty">Cant.</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  const matrix = stockMatrix(card.shown);
  if (matrix) {
    const head = matrix.columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('');
    const rows = matrix.rows
      .map((row) => `<tr><td>${escapeHtml(row.label)}</td>${row.cells.map((cell) => `<td>${cell === null ? '–' : quantityHtml(cell)}</td>`).join('')}</tr>`)
      .join('');
    return `<table><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  // Una sola variante: sus opciones ya van bajo el nombre y la cantidad en el total
  if (card.variants.length === 1 && !card.part) return '';
  const chips = card.shown.map((variant) => `<span class="chip">${escapeHtml(variantText(variant) || variant.sku)}: ${quantityHtml(variant.quantity)}</span>`).join('');
  return `<div class="list">${chips}</div>`;
}

/** El informe en hojas de 4 o 9 fotos, listo para «Guardar como PDF». `photoSource` da la imagen de cada foto. */
export function stockPhotosPrintHtml(report: StockPhotoPage, photoSource: (photoId: string, url: string) => string, fmt: Formatters, options: StockPhotosPrintOptions): string {
  const pages = printPages(buildStockCards(report.data, options.mode), options.perPage);
  const sheets = pages.map((cards, index) => {
    const body = cards
      .map((card) => {
        const photo = card.photo
          ? `<img src="${escapeHtml(photoSource(card.photo.id, card.photo.url))}" alt="" />`
          : '<div class="no-photo">Sin foto</div>';
        const part = card.part ? ` <small>· parte ${card.part.number} de ${card.part.of}</small>` : '';
        const branches = branchTotals(card.variants, report.meta.branches)
          .map((branch) => `${branch.name}: ${branch.quantity}`)
          .join(' · ');
        const variantOptions = cardOptionsText(card);
        return `<div class="card">
          <div class="photo">${photo}</div>
          <h2>${escapeHtml(card.productName)}</h2>
          ${variantOptions ? `<div class="sub"><b>${escapeHtml(variantOptions)}</b></div>` : ''}
          <div class="sub">${escapeHtml(cardSubtitle(card))}</div>
          ${quantitiesHtml(card)}
          <div class="total"><span>Total: ${card.totalQuantity}${part}</span>${options.showPrice ? `<span>${escapeHtml(priceText(card, fmt))}</span>` : ''}</div>
          ${branches ? `<div class="branches">${escapeHtml(branches)}</div>` : ''}
        </div>`;
      })
      .join('');
    return `<section class="sheet">
      <header>
        <div class="page">Impreso el: ${escapeHtml(options.printedOn)}<br />Hoja ${index + 1} de ${pages.length}</div>
        <h1>${escapeHtml(options.tenantName || 'NEGOCIO')}</h1>
        <div><b>Inventario con fotos</b> · ${report.meta.total} productos · ${report.meta.totalQuantity} unidades</div>
        <div>${escapeHtml(options.filtersText)}</div>
      </header>
      <div class="grid">${body}</div>
    </section>`;
  });
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Inventario con fotos</title><style>${printStyles(options.perPage)}</style></head><body>${sheets.join('')}</body></html>`;
}

/** La hoja de Excel: una fila por variante con su foto, para poder sumar, filtrar y ordenar. */
export function stockPhotosSheet(report: StockPhotoPage, photos: Map<string, ResizedPhoto>, options: StockPhotosExportContext): PhotoSheet {
  const branches = report.meta.branches.length > 1 ? report.meta.branches : [];
  // Una columna por atributo, para poder filtrar por cada uno
  const attributes = attributeNames(report.data.flatMap((product) => product.variants));
  const columns: PhotoSheetColumn[] = [
    { header: 'Producto', width: 34 },
    ...attributes.map((name): PhotoSheetColumn => ({ header: name, width: 18 })),
    { header: 'SKU', width: 22 },
    { header: 'Categoría', width: 18 },
    ...branches.map((branch): PhotoSheetColumn => ({ header: branch.name, width: 14, format: 'quantity', total: true })),
    { header: branches.length ? 'Cantidad total' : 'Cantidad', width: 15, format: 'quantity', total: true },
    ...(options.showPrice ? [{ header: 'Precio de venta', width: 17, format: 'money' } satisfies PhotoSheetColumn] : []),
  ];
  const rows = report.data.flatMap((product) =>
    product.variants.map((variant) => {
      const photo = variant.photo ? (photos.get(variant.photo.id) ?? null) : null;
      return {
        photo,
        photoKey: photo && variant.photo ? variant.photo.id : null,
        values: [
          product.name,
          ...attributes.map((name) => attributeValue(variant, name)),
          variant.sku,
          product.categoryName ?? '',
          ...branches.map((branch) => variant.branches.find((item) => item.branchId === branch.id)?.quantity ?? 0),
          variant.quantity,
          ...(options.showPrice ? [variant.salePrice] : []),
        ],
      };
    }),
  );
  return {
    sheetName: 'Inventario con fotos',
    titleLines: [options.tenantName || 'NEGOCIO', `Inventario con fotos · Generado el ${options.printedOn}`, options.filtersText],
    photoHeader: 'Foto',
    missingPhotoText: 'Sin foto',
    columns,
    rows,
  };
}
