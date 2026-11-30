import { describe, expect, it } from 'vitest';
import { buildSaleReceiptBytes } from '@/modules/printing/infrastructure/escpos/escpos-builder';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import { PaymentMethodType } from '@/shared/domain/enums/payments';
import { PaymentMethod, SaleStatus } from '../../domain/enums';
import type { SaleDetailEntity } from '../../domain/entities/sale.entity';
import { toSaleDetailVM, toSaleSummaryVM, toTicketSaleData } from './sale.vm';

const mxn = createFormatters({ currencyCode: 'MXN', locale: 'es-MX', timezone: 'America/Mexico_City' });
const eur = createFormatters({ currencyCode: 'EUR', locale: 'es-ES', timezone: 'Europe/Madrid' });

const sale: SaleDetailEntity = {
  id: 's1',
  invoiceNumber: '001-001-000000001',
  createdAt: new Date('2026-11-05T18:30:00Z'),
  total: 1234.5,
  subtotal: 1300,
  discountAmount: 65.5,
  status: SaleStatus.COMPLETED,
  branchName: 'Centro',
  customerName: 'Ana',
  userName: 'Cajero',
  items: [{ saleItemId: 'i', variantId: 'v', productName: 'Camisa', sku: 'A', attributes: '', quantity: 1, refundedQty: 0, exchangedQty: 0, refundableQty: 1, price: 1300, cost: 500, discountAmount: 65.5, lineTotal: 1234.5 }],
  payments: [{ paymentMethod: PaymentMethod.TARJETA, paymentMethodName: 'Tarjeta', paymentMethodType: PaymentMethodType.CARD, amount: 1234.5 }],
  refunds: [{ id: 'r', paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: PaymentMethodType.CASH, createdAt: new Date('2026-11-05T19:00:00Z'), reason: 'x', totalRefunded: 100, items: [{ id: 'ri', variantId: 'v', sku: 'A', productName: 'Camisa', quantity: 1, priceRefunded: 100 }] }],
  exchanges: [],
  totalPieces: 1,
};

describe('view-models de venta', () => {
  it('los importes y fechas salen con la moneda, el idioma y la zona de la tienda', () => {
    const vm = toSaleDetailVM(sale, mxn);
    expect(vm).toMatchObject({ totalFormatted: '$1,234.50', subtotalFormatted: '$1,300.00', discountAmountFormatted: '$65.50' });
    expect(vm.items[0]).toMatchObject({ priceFormatted: '$1,300.00', lineTotalFormatted: '$1,234.50' });
    expect(vm.payments[0]?.amountFormatted).toBe('$1,234.50');
    expect(vm.refunds[0]).toMatchObject({ totalRefundedFormatted: '$100.00' });
    expect(vm.refunds[0]?.items[0]?.priceRefundedFormatted).toBe('$100.00');
    expect(vm.dateFormatted).toMatch(/05\/11\/2026/);
  });

  it('cambiar la moneda de la tienda cambia los textos sin tocar los datos', () => {
    const vm = toSaleDetailVM(sale, eur);
    expect(vm.total).toBe(1234.5);
    expect(vm.totalFormatted).toContain('€');
    expect(vm.totalFormatted).not.toContain('$');
  });

  it('el resumen de la lista usa el mismo formato (antes usaba el idioma del navegador)', () => {
    const vm = toSaleSummaryVM({ id: 's', invoiceNumber: '1', createdAt: sale.createdAt, total: 10, discountAmount: 0, status: SaleStatus.REFUNDED, customerName: 'Ana', branchName: 'Centro' }, mxn);
    expect(vm).toMatchObject({ totalFormatted: '$10.00', discountAmountFormatted: '$0.00' });
  });

  it('la devolución de un cambio no se lista como devolución', () => {
    const [refund] = sale.refunds;
    if (!refund) throw new Error('la venta de prueba no tiene devoluciones');
    const exchange = {
      id: 'e', refundId: 'del-cambio', createdAt: sale.createdAt, branchName: '', branchAddress: '', userName: '', customerName: '', originalSale: { id: 's1', invoiceNumber: '1' }, newSale: { id: 's2', invoiceNumber: '2' },
      returned: [], returnedTotal: 10, taken: [], newTotal: 10, difference: 0,
    };

    const vm = toSaleDetailVM({ ...sale, refunds: [refund, { ...refund, id: 'del-cambio' }], exchanges: [exchange] }, mxn);

    expect(vm.returns.map((entry) => entry.id)).toEqual(['r']);
    expect(vm.refunds).toHaveLength(2);
  });

  it('el ticket lleva la fecha en el formato de la tienda y los datos de la venta', () => {
    const ticket = toTicketSaleData(sale, mxn);
    expect(ticket).toMatchObject({ invoiceNumber: '001-001-000000001', total: 1234.5, clientIdentity: '9999999999' });
    expect(ticket.createdAt).toMatch(/05\/11\/2026/);
  });

  it('al reimprimir, el descuento de un producto es el de la línea: no se multiplica otra vez por la cantidad', () => {
    // 3 unidades de $10 con $3 de descuento en toda la línea (así lo guarda el servidor)
    const [line] = sale.items;
    if (!line) throw new Error('la venta de prueba no tiene líneas');
    const discounted: SaleDetailEntity = { ...sale, subtotal: 30, total: 27, discountAmount: 3, itemsDiscountAmount: 3, items: [{ ...line, quantity: 3, price: 10, discountAmount: 3, lineTotal: 27 }] };

    const printed = new TextDecoder('latin1').decode(
      buildSaleReceiptBytes(toTicketSaleData(discounted, mxn), { format: { currencyCode: 'MXN', locale: 'es-MX' }, openDrawer: false, cutPaper: false }),
    );

    expect(printed).toMatch(/\(-10% x3\): +-\$3\.00/);
    expect(printed).not.toContain('$9.00');
  });
});
