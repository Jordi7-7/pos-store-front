import { describe, expect, it } from 'vitest';
import { PaymentMethodType, SaleStatus } from '@/shared/domain/enums/payments';
import { CashSessionDifferenceStatus, CashSessionStatus } from '../enums';
import type { CashSessionDetailsEntity, CashSessionExchangeEntity } from '../entities/cash-session.entity';
import { buildExchangeTicketData } from './exchange-ticket';

const exchange: CashSessionExchangeEntity = {
  id: 'x1', createdAt: '2026-11-05T17:30:00Z', userName: 'Ana', originalInvoiceNumber: '001', newInvoiceNumber: '002', newSaleId: 'v2', refundId: 'r1',
  returnedTotal: 50, newTotal: 65, charged: 15, returned: 0,
};

const details: CashSessionDetailsEntity = {
  session: {
    id: 's1', openingBalance: 100, closingBalance: 100, expectedBalance: 100, difference: 0, differenceStatus: CashSessionDifferenceStatus.EXACT,
    status: CashSessionStatus.CLOSED, isClosed: true, openedAt: '2026-11-05T16:00:00Z', closedAt: '2026-11-05T18:00:00Z', openedByName: 'Ana',
    branchName: 'Centro', branchAddress: 'Calle 1', cashRegisterName: 'Caja 1', cashRegisterCode: '1', totalSales: 65,
  },
  kpis: { grossSales: 65, netSales: 15, cashSales: 15, cardSales: 0, totalExpenses: 0, totalRefunds: 50, cashRefunds: 0, methods: [], salesCount: 2, expensesCount: 0, refundsCount: 1, exchanges: { count: 1, charged: 15, returned: 0 } },
  sales: [{
    id: 'v2', invoiceNumber: '002', createdAt: '2026-11-05T17:30:00Z', userName: 'Ana', customerName: 'María', customerIdentity: '1', totalItems: 1, status: SaleStatus.COMPLETED,
    subtotal: 70, discountAmount: 5, itemsDiscountAmount: 5, globalDiscountAmount: 0, total: 65, fromExchange: true,
    payments: [{ id: 'p', paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: PaymentMethodType.CASH, amount: 15 }],
    items: [{ id: 'i1', variantId: 'b', sku: 'B-1', productName: 'Pantalón', combinationText: '', attributeValues: [], quantity: 1, price: 70, subtotal: 70, discountAmount: 5, globalDiscountAmount: 0, total: 65 }],
  }],
  expenses: [],
  refunds: [{ id: 'r1', paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: PaymentMethodType.CASH, reason: 'Cambio', items: [{ name: 'Camisa', sku: 'A-1', quantity: 1, amount: 50 }], totalRefunded: 50, createdAt: '2026-11-05T17:30:00Z', userName: 'Ana', invoiceNumber: '001' }],
  exchanges: [exchange],
};

describe('comprobante de un cambio desde el resumen del turno', () => {
  it('lo devuelto sale de la devolución, lo que se llevó de la venta nueva, y el cliente es el de la venta nueva', () => {
    expect(buildExchangeTicketData(details, exchange, '05/11/2026 17:30')).toEqual({
      branchName: 'Centro', branchAddress: 'Calle 1', createdAt: '05/11/2026 17:30', userName: 'Ana', clientName: 'María',
      originalInvoiceNumber: '001', newInvoiceNumber: '002',
      returned: [{ sku: 'A-1', productName: 'Camisa', quantity: 1, amount: 50 }], returnedTotal: 50,
      taken: [{ sku: 'B-1', productName: 'Pantalón', quantity: 1, price: 70, lineDiscount: 5 }], newTotal: 65,
      difference: 15,
    });
  });

  it('si al cliente se le devolvió dinero, la diferencia es negativa', () => {
    const refunded = { ...exchange, charged: 0, returned: 10 };
    expect(buildExchangeTicketData(details, refunded, 'x')?.difference).toBe(-10);
  });

  it('sin diferencia, es cero', () => {
    expect(buildExchangeTicketData(details, { ...exchange, charged: 0, returned: 0 }, 'x')?.difference).toBe(0);
  });

  it('si el resumen no trae la venta nueva o la devolución, no se arma un comprobante a medias', () => {
    expect(buildExchangeTicketData({ ...details, sales: [] }, exchange, 'x')).toBeNull();
    expect(buildExchangeTicketData({ ...details, refunds: [] }, exchange, 'x')).toBeNull();
  });
});
