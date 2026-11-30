import { describe, expect, it } from 'vitest';
import { PaymentMethodType, SaleStatus } from '@/shared/domain/enums/payments';
import { CashSessionDifferenceStatus, CashSessionStatus } from '../enums';
import type { CashSessionDetailsEntity, CashSessionExchangeEntity, CashSessionRefundEntity, CashSessionSaleEntity } from '../entities/cash-session.entity';
import { buildClosingSummary } from './closing-summary';
import { buildClosingTicketData } from './closing-ticket';
import { netProducts, plainReturns } from './shift-movements';

const item = (sku: string, total: number) => ({
  id: sku, variantId: sku, sku, productName: `Camisa ${sku}`, combinationText: '', attributeValues: [], quantity: 1, price: total, subtotal: total, discountAmount: 0, globalDiscountAmount: 0, total,
});
const sale = (id: string, sku: string, total: number): CashSessionSaleEntity => ({
  id, invoiceNumber: id, createdAt: '2026-11-30T15:00:00Z', userName: 'Ana', customerName: 'X', customerIdentity: '1', totalItems: 1, status: SaleStatus.COMPLETED,
  subtotal: total, discountAmount: 0, itemsDiscountAmount: 0, globalDiscountAmount: 0, total, payments: [], items: [item(sku, total)],
});
const refund = (id: string, sku: string, amount: number): CashSessionRefundEntity => ({
  id, reason: 'x', paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: PaymentMethodType.CASH, totalRefunded: amount, createdAt: '2026-11-30T15:10:00Z',
  userName: 'Ana', invoiceNumber: '1', items: [{ name: `Camisa ${sku}`, sku, quantity: 1, amount }],
});
const exchange: CashSessionExchangeEntity = {
  id: 'e', createdAt: '2026-11-30T15:10:00Z', userName: 'Ana', originalInvoiceNumber: 's1', newInvoiceNumber: 's2', newSaleId: 's2', refundId: 'cambio',
  returnedTotal: 9, newTotal: 9, charged: 0, returned: 0,
};

/** Se vendió una M, se cambió por una L, y aparte se devolvió una gorra de otro turno. */
const details: CashSessionDetailsEntity = {
  session: {
    id: 's', openingBalance: 0, closingBalance: null, expectedBalance: 3, difference: null, differenceStatus: CashSessionDifferenceStatus.PENDING, status: CashSessionStatus.OPEN,
    isClosed: false, openedAt: '2026-11-30T14:00:00Z', closedAt: null, openedByName: 'Ana', branchName: 'Centro', branchAddress: '', cashRegisterName: 'Caja', cashRegisterCode: '1', totalSales: 3,
  },
  kpis: { grossSales: 9, netSales: 3, cashSales: 9, cardSales: 0, totalExpenses: 0, totalRefunds: 6, cashRefunds: 6, methods: [], salesCount: 1, expensesCount: 0, refundsCount: 1, exchanges: { count: 1, charged: 0, returned: 0 } },
  sales: [sale('s1', 'M', 9), sale('s2', 'L', 9)],
  expenses: [],
  refunds: [refund('cambio', 'M', 9), refund('devolucion', 'GORRA', 6)],
  exchanges: [exchange],
};

describe('movimientos de un turno con cambios de prenda', () => {
  it('la devolución de un cambio no es una devolución más', () => {
    expect(plainReturns(details).map((entry) => entry.id)).toEqual(['devolucion']);
  });

  it('de las prendas cuenta lo que de verdad salió: la L; la M volvió en el cambio', () => {
    expect(netProducts(details)).toEqual([{ sku: 'L', name: 'Camisa L', attributeValues: [], quantity: 1, subtotal: 9, discount: 0, total: 9 }]);
  });

  it('si la prenda cambiada era de un turno anterior, aparece en negativo y las piezas suman cero', () => {
    const onlyExchange = { ...details, sales: [sale('s2', 'L', 9)], refunds: [refund('cambio', 'M', 9)] };

    expect(netProducts(onlyExchange).map((product) => [product.sku, product.quantity, product.total])).toEqual([['L', 1, 9], ['M', -1, -9]]);
    expect(buildClosingSummary(onlyExchange).totalPieces).toBe(0);
  });

  it('el cierre y el corte Z separan devoluciones y cambios', () => {
    const summary = buildClosingSummary(details);
    expect(summary).toMatchObject({ refundsTotal: 6, exchangesCount: 1, exchangeReturned: 0, totalPieces: 1, salesCount: 1 });

    const ticket = buildClosingTicketData(details);
    expect(ticket).toMatchObject({ refundsTotal: 6, exchangesCount: 1, exchangeReturnedTotal: 0, totalPieces: 1 });
    expect(ticket.refundsList.map((entry) => entry.id)).toEqual(['devolucion']);
  });
});
