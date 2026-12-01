import { escapeHtml } from '@/shared/domain/rules/escape-html';
import type { Formatters } from '@/shared/presentation/formatting/formatters';
import type { TableSheet } from '../../application/ports/table-export';
import type { ValuedInventoryRow } from '../../domain/entities/report.entity';
import type { InventoryTotals } from '../../domain/rules/report-totals';
import { cell, reportDocumentHtml } from './report-document';

/** Existencias valuadas listas para imprimir. */
export function valuedInventoryPrintHtml(rows: ValuedInventoryRow[], totals: InventoryTotals, fmt: Formatters, context: { tenantName: string; printedOn: string }): string {
  const rowsHtml = rows
    .map(
      (row) => `
    <tr>
      <td>${escapeHtml(row.sku)}</td>
      ${cell(row.name, undefined, 'text-transform: uppercase;')}
      ${cell(Math.floor(row.quantity), 'right')}
      ${cell(fmt.money(Number(row.purchasePrice)), 'right')}
      ${cell(fmt.money(Number(row.totalValue)), 'right')}
    </tr>`,
    )
    .join('');

  return reportDocumentHtml({
    title: 'Reporte de Existencias Valuadas',
    tenantName: context.tenantName,
    infoLines: [{ text: 'Valores consolidados de inventario actual' }],
    printedOn: context.printedOn,
    columns: [
      { label: 'SKU', width: 20 },
      { label: 'Nombre', width: 45 },
      { label: 'Cantidad', width: 10, align: 'right' },
      { label: 'Precio de compra', width: 12, align: 'right' },
      { label: 'Total', width: 13, align: 'right' },
    ],
    rowsHtml,
    totalRowHtml: `<tr class="total-row"><td colspan="2">Gran total...</td>${cell(Math.floor(totals.quantity), 'right')}${cell('-', 'right')}${cell(fmt.money(Number(totals.totalValue)), 'right')}</tr>`,
  });
}

/** Existencias valuadas en Excel: los importes y cantidades van como números para poder sumar y filtrar. */
export function valuedInventorySheet(rows: ValuedInventoryRow[], context: { tenantName: string; printedOn: string }): TableSheet {
  return {
    name: 'Existencias valuadas',
    titleLines: [context.tenantName || 'NEGOCIO', `Existencias valuadas · Generado el ${context.printedOn}`],
    columns: [
      { header: 'SKU', width: 22 },
      { header: 'Nombre', width: 48 },
      { header: 'Cantidad', width: 12, total: true },
      { header: 'Precio de compra', width: 18, format: 'money' },
      { header: 'Total', width: 16, format: 'money', total: true },
    ],
    rows: rows.map((row) => [row.sku, row.name, Number(row.quantity), Number(row.purchasePrice), Number(row.totalValue)]),
  };
}
