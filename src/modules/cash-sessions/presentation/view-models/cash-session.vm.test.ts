import { describe, expect, it } from 'vitest';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import { PaymentMethodType, SaleStatus } from '@/shared/domain/enums/payments';
import { CashSessionDifferenceStatus, CashSessionStatus } from '../../domain/enums';
import type { CashSessionDetailsEntity, CashSessionHeaderEntity } from '../../domain/entities/cash-session.entity';
import { buildClosingSummary } from '../../domain/rules/closing-summary';
import { toCashSessionDetailsVM, toCashSessionHeaderVM } from './cash-session.vm';

const mxn = createFormatters({ currencyCode: 'MXN', locale: 'es-MX', timezone: 'America/Mexico_City' });
const eur = createFormatters({ currencyCode: 'EUR', locale: 'es-ES', timezone: 'Europe/Madrid' });

const header = (overrides: Partial<CashSessionHeaderEntity> = {}): CashSessionHeaderEntity => ({
  id: 's1',
  openingBalance: 100,
  closingBalance: 100,
  expectedBalance: 100,
  difference: 0,
  differenceStatus: CashSessionDifferenceStatus.EXACT,
  status: CashSessionStatus.CLOSED,
  isClosed: true,
  openedAt: '2026-11-05T16:00:00Z',
  closedAt: '2026-11-05T18:15:00Z',
  openedByName: 'Cajero',
  branchName: 'Centro',
  branchAddress: '',
  cashRegisterName: 'Caja 1',
  cashRegisterCode: '1',
  totalSales: 310,
  ...overrides,
});

describe('view-model del turno', () => {
  it('unas ventas netas negativas (más devuelto que vendido) llevan el signo delante, en la lista y en el arqueo', () => {
    // El formato de Ecuador pondría el signo entre el símbolo y el número («$-3,33»)
    const ecu = createFormatters({ currencyCode: 'USD', locale: 'es-EC', timezone: 'America/Guayaquil' });
    const kpis = { grossSales: 0, netSales: -3.33, cashSales: 0, cardSales: 0, totalExpenses: 0, totalRefunds: 3.33, cashRefunds: 3.33, methods: [], salesCount: 0, expensesCount: 0, refundsCount: 1, exchanges: { count: 0, charged: 0, returned: 0 } };
    const details = toCashSessionDetailsVM({ session: header({ totalSales: -3.33 }), kpis, sales: [], expenses: [], refunds: [], exchanges: [] }, ecu);

    expect(details.kpis.netSalesFormatted).toMatch(/^-\$\s?3,33$/);
    expect(details.session.totalSalesFormatted).toMatch(/^-\$\s?3,33$/);
  });

  it('los importes salen con la moneda de la tienda, también el cuadre exacto (antes llevaba "$0.00" fijo)', () => {
    expect(toCashSessionHeaderVM(header(), mxn).differenceStatusText).toBe('Exacto ($0.00)');
    const eurText = toCashSessionHeaderVM(header(), eur).differenceStatusText;
    expect(eurText).toMatch(/^Exacto \(/);
    expect(eurText).toContain('€');
    expect(eurText).not.toContain('$');
  });

  it('sobrante y faltante muestran el importe con signo y en la moneda de la tienda', () => {
    expect(toCashSessionHeaderVM(header({ difference: 5.5, differenceStatus: CashSessionDifferenceStatus.SURPLUS }), mxn).differenceStatusText).toBe('Sobran +$5.50');
    expect(toCashSessionHeaderVM(header({ difference: -3, differenceStatus: CashSessionDifferenceStatus.SHORTAGE }), mxn).differenceStatusText).toBe('Faltan -$3.00');
  });

  it('turno abierto: en curso, sin cierre, duración hasta ahora', () => {
    const vm = toCashSessionHeaderVM(header({ status: CashSessionStatus.OPEN, isClosed: false, closedAt: null, closingBalance: null, difference: null, differenceStatus: CashSessionDifferenceStatus.PENDING }), mxn);
    expect(vm.differenceStatusText).toBe('En turno');
    expect(vm.closedAtFormatted).toBe('Sesión activa');
    expect(vm.timeRangeFormatted).toMatch(/^Desde .* \(En curso\)$/);
  });

  it('la hora está en la zona de la tienda y la duración es la del turno', () => {
    const vm = toCashSessionHeaderVM(header(), mxn);
    expect(vm.openTimeFormatted).toMatch(/10:00/); // 16:00Z en México (UTC-6)
    expect(vm.durationFormatted).toBe('2h 15m');
  });

  it('detalle: importes con signo en gastos y devoluciones, etiquetas en singular/plural y estado de venta', () => {
    const entity: CashSessionDetailsEntity = {
      session: header(),
      kpis: { grossSales: 310, netSales: 0, cashSales: 310, cardSales: 0, totalExpenses: 20, totalRefunds: 310, cashRefunds: 10, methods: [{ code: 'EFECTIVO', name: 'Efectivo', type: PaymentMethodType.CASH, sales: 310, refunds: 10 }], salesCount: 1, expensesCount: 1, refundsCount: 2, exchanges: { count: 0, charged: 0, returned: 0 } },
      sales: [
        {
          id: 'v1', invoiceNumber: '001-001-000000001', createdAt: '2026-11-05T17:00:00Z', userName: 'Cajero', customerName: 'X', customerIdentity: '1',
          totalItems: 1, status: SaleStatus.PARTIALLY_REFUNDED, subtotal: 310, discountAmount: 0, itemsDiscountAmount: 0, globalDiscountAmount: 0, total: 310,
          payments: [{ id: 'p', paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: PaymentMethodType.CASH, amount: 310 }, { id: 'q', paymentMethod: 'TARJETA', paymentMethodName: 'Tarjeta', paymentMethodType: PaymentMethodType.CARD, amount: 0 }],
          items: [{ id: 'i', variantId: 'v', sku: 'A', productName: 'Camisa', combinationText: 'Estándar', attributeValues: [], quantity: 1, price: 310, subtotal: 310, discountAmount: 0, globalDiscountAmount: 0, total: 310 }],
        },
      ],
      expenses: [{ id: 'e', description: 'Hielo', amount: 20, createdAt: '2026-11-05T17:10:00Z', userName: 'Cajero', category: 'General' }],
      refunds: [{ id: 'r', paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: PaymentMethodType.CASH, reason: 'x', items: [], totalRefunded: 310, createdAt: '2026-11-05T17:20:00Z', userName: 'Cajero', invoiceNumber: '001' }],
      exchanges: [],
    };
    const vm = toCashSessionDetailsVM(entity, mxn);
    expect(vm.kpis).toMatchObject({ totalExpensesFormatted: '-$20.00', totalRefundsFormatted: '-$310.00', expensesLabel: '1 salida', refundsLabel: '2 reembolsos' });
    expect(vm.sales[0]).toMatchObject({ status: SaleStatus.PARTIALLY_REFUNDED, totalFormatted: '$310.00', paymentMethodsLabel: 'Efectivo / Tarjeta' });
    expect(vm.kpis.cashRefundsFormatted).toBe('-$10.00');
    expect(vm.kpis.methodsFormatted).toEqual([{ code: 'EFECTIVO', name: 'Efectivo', salesFormatted: '$310.00', refundsFormatted: '$10.00' }]);
    expect(vm.sales[0]?.items[0]).toMatchObject({ priceFormatted: '$310.00', totalFormatted: '$310.00' });
    expect(vm.expenses[0]?.amountFormatted).toBe('-$20.00');
    expect(vm.refunds[0]?.totalRefundedFormatted).toBe('-$310.00');
  });

  it('el cierre sale igual calculado desde la pantalla que desde los datos: lo cambiado no cuenta como vendido', () => {
    const item = { id: 'i', variantId: 'v', sku: 'M', productName: 'Camisa', combinationText: '', attributeValues: [], quantity: 1, price: 9, subtotal: 9, discountAmount: 0, globalDiscountAmount: 0, total: 9 };
    const sale = { id: 's2', invoiceNumber: '2', createdAt: '2026-11-30T15:00:00Z', userName: 'Ana', customerName: 'X', customerIdentity: '1', totalItems: 1, status: SaleStatus.COMPLETED, subtotal: 9, discountAmount: 0, itemsDiscountAmount: 0, globalDiscountAmount: 0, total: 9, payments: [], items: [{ ...item, sku: 'L' }] };
    const entity: CashSessionDetailsEntity = {
      session: header(),
      kpis: { grossSales: 0, netSales: 0, cashSales: 0, cardSales: 0, totalExpenses: 0, totalRefunds: 0, cashRefunds: 0, methods: [], salesCount: 0, expensesCount: 0, refundsCount: 0, exchanges: { count: 1, charged: 0, returned: 0 } },
      sales: [sale],
      expenses: [],
      refunds: [{ id: 'r', reason: 'x', paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: PaymentMethodType.CASH, totalRefunded: 9, createdAt: '2026-11-30T15:00:00Z', userName: 'Ana', invoiceNumber: '1', items: [{ name: 'Camisa', sku: 'M', quantity: 1, amount: 9 }] }],
      exchanges: [{ id: 'e', createdAt: '2026-11-30T15:00:00Z', userName: 'Ana', originalInvoiceNumber: '1', newInvoiceNumber: '2', newSaleId: 's2', refundId: 'r', returnedTotal: 9, newTotal: 9, charged: 0, returned: 0 }],
    };

    const vm = toCashSessionDetailsVM(entity, mxn);

    expect(buildClosingSummary(vm).productsSummary).toEqual(buildClosingSummary(entity).productsSummary);
    expect(buildClosingSummary(vm).totalPieces).toBe(0);
    // La devolución del cambio no se lista como devolución
    expect(vm.returns).toEqual([]);
  });
});
