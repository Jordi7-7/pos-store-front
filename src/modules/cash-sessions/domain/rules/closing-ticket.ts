import type { ClosingTicketData } from '@/modules/printing/domain/entities/ticket';
import { Money } from '@/shared/domain/value-objects/money';
import type { CashSessionDetailsEntity } from '../entities/cash-session.entity';
import { CashSessionStatus } from '../enums';
import { netProducts, plainReturns } from './shift-movements';

/** Datos del corte Z de un turno, a partir de su resumen. Solo reordena lo que el servidor calculó. */
export function buildClosingTicketData(details: CashSessionDetailsEntity): ClosingTicketData {
  const { session, kpis } = details;

  // 1. Productos del turno agrupados por SKU (sin lo que volvió en cambios)
  const productsList = netProducts(details).map(({ sku, name, quantity, subtotal, discount, total }) => ({ sku, name, quantity, subtotal, discount, total }));
  const refundsTotal = Money.of(kpis.totalRefunds).minus(Money.of(kpis.exchanges.returned)).toNumber();

  // 2. Subtotales y descuentos de las ventas
  const salesSubtotal = details.sales.reduce((sum, sale) => {
    const itemsGross = sale.items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    return sum + (sale.subtotal > 0 ? sale.subtotal : itemsGross);
  }, 0);
  const discountsTotal = details.sales.reduce((sum, sale) => sum + sale.discountAmount, 0);

  return {
    id: session.id,
    openedAt: session.openedAt,
    closedAt: session.closedAt || undefined,
    openingBalance: session.openingBalance,
    closingBalance: session.closingBalance ?? session.expectedBalance ?? 0,
    expectedBalance: session.expectedBalance ?? 0,
    salesTotal: kpis.netSales,
    salesSubtotal: salesSubtotal > 0 ? salesSubtotal : undefined,
    discountsTotal: discountsTotal > 0 ? discountsTotal : undefined,
    expensesTotal: kpis.totalExpenses,
    refundsTotal: refundsTotal > 0 ? refundsTotal : undefined,
    exchangesCount: kpis.exchanges.count,
    exchangeReturnedTotal: kpis.exchanges.returned,
    cashRefundsTotal: kpis.cashRefunds,
    cashSales: kpis.cashSales,
    methodSales: kpis.methods.map((method) => ({ name: method.name, type: method.type, amount: method.sales })),
    salesCount: kpis.salesCount || details.sales.length,
    totalPieces: productsList.reduce((acc, product) => acc + product.quantity, 0),
    cashRegisterName: session.cashRegisterName,
    expensesList: details.expenses.map((expense) => ({ description: expense.description, amount: expense.amount, createdAt: expense.createdAt })),
    productsList,
    refundsList: plainReturns(details).map((refund) => ({ id: refund.id, reason: refund.reason, items: refund.items })),
    salesList: details.sales.map((sale) => ({
      invoiceNumber: sale.invoiceNumber,
      createdAt: sale.createdAt,
      total: sale.total,
      paymentMethods: sale.payments.map((payment) => payment.paymentMethodName),
    })),
    userName: session.openedByName,
    branchName: session.branchName,
    branchAddress: session.branchAddress,
    isClosed: session.status === CashSessionStatus.CLOSED || !!session.closedAt,
  };
}
