import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { buildSaleReceiptBytes } from '@/modules/printing/infrastructure/escpos/escpos-builder';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import { PaymentMethodType, SaleStatus } from '@/shared/domain/enums/payments';
import { CashSessionDifferenceStatus, CashSessionStatus } from '../../domain/enums';
import type { CashSessionDetailsEntity } from '../../domain/entities/cash-session.entity';
import { toCashSessionDetailsVM } from '../view-models/cash-session.vm';
import { useAuditReprint } from './useAuditReprint';

const mxn = createFormatters({ currencyCode: 'MXN', locale: 'es-MX', timezone: 'America/Mexico_City' });
vi.mock('@/modules/auth/presentation/hooks/useFormatters', () => ({ useFormatters: () => mxn }));

/** Un turno con una venta cobrada el 26 de noviembre a las 20:28 de México. */
const entity: CashSessionDetailsEntity = {
  session: {
    id: 's1', openingBalance: 100, closingBalance: null, expectedBalance: 100, difference: null, differenceStatus: CashSessionDifferenceStatus.PENDING,
    status: CashSessionStatus.OPEN, isClosed: false, openedAt: '2026-11-26T16:00:00Z', closedAt: null, openedByName: 'Cajero', branchName: 'Centro',
    branchAddress: '', cashRegisterName: 'Caja 1', cashRegisterCode: '1', totalSales: 1199,
  },
  kpis: { grossSales: 1199, netSales: 1199, cashSales: 1199, cardSales: 0, totalExpenses: 0, totalRefunds: 0, cashRefunds: 0, methods: [], salesCount: 1, expensesCount: 0, refundsCount: 0, exchanges: { count: 0, charged: 0, returned: 0 } },
  sales: [
    {
      id: 'v1', invoiceNumber: '002-001-000000609', createdAt: '2026-11-27T02:28:00Z', userName: 'Cajero', customerName: 'Consumidor Final', customerIdentity: '9999999999999',
      totalItems: 1, status: SaleStatus.COMPLETED, subtotal: 1199, discountAmount: 0, itemsDiscountAmount: 0, globalDiscountAmount: 0, total: 1199,
      payments: [{ id: 'p', paymentMethod: 'BANCO', paymentMethodName: 'Banco', paymentMethodType: PaymentMethodType.TRANSFER, referenceNumber: '55', amount: 1199 }], items: [],
    },
  ],
  expenses: [],
  refunds: [],
  exchanges: [],
};

describe('reimprimir una venta desde el detalle del turno', () => {
  it('el ticket lleva la fecha además de la hora, aunque la lista solo muestre la hora', () => {
    const details = toCashSessionDetailsVM(entity, mxn);
    const { result } = renderHook(() => useAuditReprint(details, entity));
    const [sale] = details.sales;
    if (!sale) throw new Error('el turno de prueba no tiene ventas');

    act(() => result.current.printSale(sale));

    expect(sale.createdAtFormatted).not.toContain('26/11/2026');
    expect(result.current.saleTicket?.createdAt).toMatch(/^26\/11\/2026, 08:28/);
  });

  it('el descuento de un producto es el de la línea: no se multiplica otra vez por la cantidad', () => {
    const [stored] = entity.sales;
    if (!stored) throw new Error('el turno de prueba no tiene ventas');
    const item = { id: 'i', variantId: 'v', sku: 'GOR', productName: 'Gorra', combinationText: 'Estándar', attributeValues: [], quantity: 3, price: 10, subtotal: 30, discountAmount: 3, globalDiscountAmount: 0, total: 27 };
    const discounted: CashSessionDetailsEntity = { ...entity, sales: [{ ...stored, subtotal: 30, total: 27, discountAmount: 3, itemsDiscountAmount: 3, items: [item] }] };
    const details = toCashSessionDetailsVM(discounted, mxn);
    const { result } = renderHook(() => useAuditReprint(details, discounted));
    const [sale] = details.sales;
    if (!sale) throw new Error('el turno de prueba no tiene ventas');

    act(() => result.current.printSale(sale));

    const ticket = result.current.saleTicket;
    if (!ticket) throw new Error('no se armó el ticket');
    const printed = new TextDecoder('latin1').decode(buildSaleReceiptBytes(ticket, { format: { currencyCode: 'MXN', locale: 'es-MX' }, openDrawer: false, cutPaper: false }));
    expect(printed).toMatch(/\(-10% x3\): +-\$3\.00/);
    expect(printed).not.toContain('$9.00');
  });
});
