import { describe, expect, it } from 'vitest';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import type { SalesCostReportRow } from '../../domain/entities/report.entity';
import { salesCostPrintHtml, salesCostSheets } from './sales-cost.export';
import { valuedInventorySheet } from './valued-inventory.export';

const fmt = createFormatters({ currencyCode: 'USD', locale: 'es-EC', timezone: 'America/Guayaquil' });
const totals = { pieces: 2, sales: 20, cost: 12, difference: 8 };
const row: SalesCostReportRow = {
  id: '1', invoiceNumber: 'F-1', createdAt: '2026-01-02T15:00:00Z', clientName: '<img src=x onerror=alert(1)>', pieces: 2, salePrice: 20, costPrice: 12, difference: 8, status: 'COMPLETED',
  items: [{ id: 'i', variantId: 'v', productName: 'Tom & <b>Jerry</b>', sku: 'A"1', quantity: 2, refundedQuantity: 0, netQuantity: 2, unitCost: 6, totalCost: 12, unitPrice: 10, discountAmount: 0, totalPrice: 20, profit: 8 }],
};

describe('informe de costo de ventas impreso', () => {
  const html = salesCostPrintHtml([row], totals, fmt, { tenantName: 'Mi <Tienda>', period: '01/01 al 02/01', printedOn: '05/01/2026' });

  it('escapa los datos de la base: un cliente o producto con HTML no inyecta etiquetas', () => {
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<b>Jerry</b>');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('Tom &amp; &lt;b&gt;Jerry&lt;/b&gt;');
    expect(html).toContain('Mi &lt;Tienda&gt;');
  });

  it('incluye factura, importes con la moneda de la tienda y el gran total', () => {
    expect(html).toContain('F-1');
    expect(html).toContain(fmt.money(20));
    expect(html).toContain('Gran total...');
  });
});

describe('excel de costo de ventas', () => {
  const context = { tenantName: 'Mi tienda', period: '01/01 al 02/01', timezone: 'America/Guayaquil' };

  it('una hoja con una fila por venta y otra con una por producto, cada dato en su columna', () => {
    const [sales, detail] = salesCostSheets([row], context);

    expect(sales?.columns.map((column) => column.header)).toEqual(['Factura', 'Fecha', 'Cliente', 'Pzas', 'Precio de venta', 'Precio de costo', 'Diferencia']);
    expect(sales?.rows).toEqual([['F-1', new Date(Date.UTC(2026, 0, 2)), row.clientName, 2, 20, 12, 8]]);
    expect(detail?.rows).toEqual([['F-1', new Date(Date.UTC(2026, 0, 2)), row.clientName, 'A"1', 'Tom & <b>Jerry</b>', 2, 0, 2, 6, 10, 0, 20, 12, 8]]);
    expect(detail?.columns).toHaveLength(detail?.rows[0]?.length ?? 0);
  });

  it('la fecha es la del día en la tienda, no la de UTC', () => {
    const [sales] = salesCostSheets([{ ...row, createdAt: '2026-01-02T03:00:00Z' }], context);
    expect(sales?.rows[0]?.[1]).toEqual(new Date(Date.UTC(2026, 0, 1)));
  });
});

describe('excel de existencias valuadas', () => {
  it('una fila por variante con números, sin recortar cantidades decimales', () => {
    const sheet = valuedInventorySheet([{ sku: 'A-1', name: 'Tela', quantity: 2.5, purchasePrice: 4, totalValue: 10 }], { tenantName: 'Mi tienda', printedOn: '05/01/2026' });

    expect(sheet.rows).toEqual([['A-1', 'Tela', 2.5, 4, 10]]);
    expect(sheet.columns.filter((column) => column.total).map((column) => column.header)).toEqual(['Cantidad', 'Total']);
  });
});
