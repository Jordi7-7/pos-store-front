import { escapeHtml } from '@/shared/domain/rules/escape-html';
import type { Formatters } from '@/shared/presentation/formatting/formatters';
import type { TableSheet } from '../../application/ports/table-export';
import type { SalesCostReportRow } from '../../domain/entities/report.entity';
import type { SalesCostTotals } from '../../domain/rules/report-totals';
import { cell, reportDocumentHtml } from './report-document';

interface PrintContext {
  tenantName: string;
  period: string;
  printedOn: string;
}

const money = (fmt: Formatters, value: number) => fmt.money(Number(value));

function itemRowsHtml(row: SalesCostReportRow, fmt: Formatters): string {
  if (!row.items || row.items.length === 0) return '';
  const items = row.items
    .map(
      (item) => `
      <tr style="background-color: #fafafa; font-size: 8.5px; color: #555;">
        <td style="padding-left: 14px;">↳ ${item.sku ? `[${escapeHtml(item.sku)}] ` : ''}${escapeHtml(item.productName)}</td>
        <td></td>
        ${cell(`Costo U: ${fmt.money(item.unitCost)} | Venta U: ${fmt.money(item.unitPrice)}`, 'right')}
        ${cell(item.quantity, 'right')}
        ${cell(fmt.money(item.totalPrice), 'right')}
        ${cell(fmt.money(item.totalCost), 'right')}
        ${cell(fmt.money(item.profit), 'right')}
      </tr>`,
    )
    .join('');
  return `
    <tr style="background-color: #f0f0f0; font-size: 8px; font-weight: bold; color: #666;">
      <td colspan="7" style="padding-left: 14px; text-transform: uppercase;">Detalle de productos:</td>
    </tr>${items}`;
}

/** Informe de costo de ventas listo para imprimir. Todo dato de la base se escapa antes de entrar en el HTML. */
export function salesCostPrintHtml(rows: SalesCostReportRow[], totals: SalesCostTotals, fmt: Formatters, context: PrintContext): string {
  const rowsHtml = rows
    .map(
      (row) => `
    <tr style="border-top: 1px solid #ccc; font-weight: 500;">
      <td><strong>${escapeHtml(row.invoiceNumber)}</strong></td>
      ${cell(fmt.shortDate(row.createdAt))}
      ${cell(row.clientName, undefined, 'text-transform: uppercase;')}
      ${cell(Math.floor(row.pieces), 'right')}
      ${cell(money(fmt, row.salePrice), 'right')}
      ${cell(money(fmt, row.costPrice), 'right')}
      ${cell(money(fmt, row.difference), 'right')}
    </tr>${itemRowsHtml(row, fmt)}`,
    )
    .join('');

  return reportDocumentHtml({
    title: 'Resumen de costo de ventas por documentos',
    tenantName: context.tenantName,
    infoLines: [{ text: 'Documentos: Factura (Solo completadas)' }, { text: `Período: ${context.period}`, bold: true }],
    printedOn: context.printedOn,
    columns: [
      { label: 'Factura', width: 15 },
      { label: 'Fecha', width: 10 },
      { label: 'Cliente', width: 30 },
      { label: 'Pzas', width: 9, align: 'right' },
      { label: 'Precio de venta', width: 12, align: 'right' },
      { label: 'Precio de costo', width: 12, align: 'right' },
      { label: 'Diferencia', width: 12, align: 'right' },
    ],
    rowsHtml,
    totalRowHtml: `<tr class="total-row"><td colspan="3">Gran total...</td>${cell(Math.floor(totals.pieces), 'right')}${cell(money(fmt, totals.sales), 'right')}${cell(money(fmt, totals.cost), 'right')}${cell(money(fmt, totals.difference), 'right')}</tr>`,
  });
}

/** El día de la venta en la zona horaria de la tienda, como fecha de Excel (sin hora). */
function saleDay(iso: string, timezone: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === type)?.value);
  return new Date(Date.UTC(part('year'), part('month') - 1, part('day')));
}

/**
 * El informe en dos hojas: una fila por venta y, aparte, una por producto vendido. Separadas para que la suma de una
 * columna no cuente dos veces la misma venta.
 */
export function salesCostSheets(rows: SalesCostReportRow[], context: { tenantName: string; period: string; timezone: string }): TableSheet[] {
  const titleLines = (title: string) => [context.tenantName || 'NEGOCIO', `${title} · Período: ${context.period}`];
  return [
    {
      name: 'Ventas',
      titleLines: titleLines('Costo de ventas por documento'),
      columns: [
        { header: 'Factura', width: 20 },
        { header: 'Fecha', width: 13, format: 'date' },
        { header: 'Cliente', width: 36 },
        { header: 'Pzas', width: 9, total: true },
        { header: 'Precio de venta', width: 17, format: 'money', total: true },
        { header: 'Precio de costo', width: 17, format: 'money', total: true },
        { header: 'Diferencia', width: 15, format: 'money', total: true },
      ],
      rows: rows.map((row) => [row.invoiceNumber, saleDay(row.createdAt, context.timezone), row.clientName, Number(row.pieces), Number(row.salePrice), Number(row.costPrice), Number(row.difference)]),
    },
    {
      name: 'Detalle por producto',
      titleLines: titleLines('Costo de ventas por producto'),
      columns: [
        { header: 'Factura', width: 20 },
        { header: 'Fecha', width: 13, format: 'date' },
        { header: 'Cliente', width: 30 },
        { header: 'SKU', width: 20 },
        { header: 'Producto', width: 40 },
        { header: 'Vendidas', width: 11, total: true },
        { header: 'Devueltas', width: 12, total: true },
        { header: 'Netas', width: 9, total: true },
        { header: 'Costo unit.', width: 13, format: 'money' },
        { header: 'Precio unit.', width: 13, format: 'money' },
        { header: 'Descuento', width: 13, format: 'money', total: true },
        { header: 'Total venta', width: 14, format: 'money', total: true },
        { header: 'Total costo', width: 14, format: 'money', total: true },
        { header: 'Ganancia', width: 13, format: 'money', total: true },
      ],
      rows: rows.flatMap((row) =>
        (row.items ?? []).map((item) => [
          row.invoiceNumber,
          saleDay(row.createdAt, context.timezone),
          row.clientName,
          item.sku,
          item.productName,
          item.quantity,
          item.refundedQuantity,
          item.netQuantity,
          item.unitCost,
          item.unitPrice,
          item.discountAmount,
          item.totalPrice,
          item.totalCost,
          item.profit,
        ]),
      ),
    },
  ];
}
