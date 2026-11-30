import { withLeadingMinus } from '@/shared/domain/rules/format-money';
import { Money } from '@/shared/domain/value-objects/money';
import type { Formatters } from '@/shared/presentation/formatting/formatters';
import { SaleStatus } from '@/shared/domain/enums/payments';
import { CashSessionDifferenceStatus } from '../../domain/enums';
import { plainReturns } from '../../domain/rules/shift-movements';
import type {
  CashSessionDetailsEntity,
  CashSessionExchangeEntity,
  CashSessionExpenseEntity,
  CashSessionHeaderEntity,
  CashSessionRefundEntity,
  CashSessionSaleEntity,
  CashSessionSaleItemEntity,
  CashSessionSalePaymentEntity,
  SessionKPIsEntity,
} from '../../domain/entities/cash-session.entity';

/**
 * View-models del turno de caja: la entidad más los textos listos para mostrar (moneda, hora y
 * idioma de la tienda). Son funciones puras: mismos datos y mismo formato, mismos textos.
 */

export type CashSessionHeaderVM = CashSessionHeaderEntity & {
  openingBalanceFormatted: string;
  closingBalanceFormatted: string;
  expectedBalanceFormatted: string;
  differenceFormatted: string;
  differenceStatusText: string;
  openedAtFormatted: string;
  closedAtFormatted: string;
  dateFormatted: string;
  openTimeFormatted: string;
  closeTimeFormatted: string;
  timeRangeFormatted: string;
  durationFormatted: string;
  totalSalesFormatted: string;
};

export type SessionKPIsVM = SessionKPIsEntity & {
  grossSalesFormatted: string;
  netSalesFormatted: string;
  cashSalesFormatted: string;
  cardSalesFormatted: string;
  totalExpensesFormatted: string;
  totalRefundsFormatted: string;
  cashRefundsFormatted: string;
  methodsFormatted: { code: string; name: string; salesFormatted: string; refundsFormatted: string }[];
  expensesLabel: string;
  refundsLabel: string;
  /** Lo devuelto en devoluciones, sin lo de los cambios. */
  returnsTotal: number;
  returnsFormatted: string;
  exchangeReturnedFormatted: string;
};

export type CashSessionSaleItemVM = CashSessionSaleItemEntity & { priceFormatted: string; totalFormatted: string };
export type CashSessionSalePaymentVM = CashSessionSalePaymentEntity & { amountFormatted: string };
export type CashSessionSaleVM = Omit<CashSessionSaleEntity, 'items' | 'payments'> & {
  items: CashSessionSaleItemVM[];
  payments: CashSessionSalePaymentVM[];
  createdAtFormatted: string;
  statusLabel: string;
  subtotalFormatted: string;
  discountAmountFormatted: string;
  totalFormatted: string;
  paymentMethodsLabel: string;
  /** Si la venta salió de un cambio: lo que de verdad se movió («cobrado $15.00»). */
  exchangeNote?: string;
};
export type CashSessionExchangeVM = CashSessionExchangeEntity & {
  createdAtFormatted: string;
  returnedTotalFormatted: string;
  newTotalFormatted: string;
  settlement: string;
};
export type CashSessionExpenseVM = CashSessionExpenseEntity & { amountFormatted: string; createdAtFormatted: string };
export type CashSessionRefundVM = CashSessionRefundEntity & { totalRefundedFormatted: string; createdAtFormatted: string };

export interface CashSessionDetailsVM {
  session: CashSessionHeaderVM;
  kpis: SessionKPIsVM;
  sales: CashSessionSaleVM[];
  expenses: CashSessionExpenseVM[];
  /** Todas, también las que forman parte de un cambio (igual que en los datos). */
  refunds: CashSessionRefundVM[];
  /** Las que se muestran como devoluciones: sin las de los cambios, que van en `exchanges`. */
  returns: CashSessionRefundVM[];
  exchanges: CashSessionExchangeVM[];
}

const SALE_STATUS_LABEL: Record<SaleStatus, string> = {
  [SaleStatus.COMPLETED]: 'Completada',
  [SaleStatus.PARTIALLY_REFUNDED]: 'Dev. Parcial',
  [SaleStatus.REFUNDED]: 'Reembolsada',
  [SaleStatus.CANCELLED]: 'Cancelada',
};

function differenceText(session: CashSessionHeaderEntity, fmt: Formatters): string {
  const { difference } = session;
  switch (session.differenceStatus) {
    case CashSessionDifferenceStatus.PENDING:
      return 'En turno';
    case CashSessionDifferenceStatus.SURPLUS:
      return `Sobran +${fmt.money(difference)}`;
    case CashSessionDifferenceStatus.SHORTAGE:
      return `Faltan -${fmt.money(Math.abs(difference ?? 0))}`;
    default:
      return `Exacto (${fmt.money(0)})`;
  }
}

export function toCashSessionHeaderVM(entity: CashSessionHeaderEntity, fmt: Formatters): CashSessionHeaderVM {
  const openTime = fmt.time(entity.openedAt);
  const closeTime = entity.closedAt ? fmt.time(entity.closedAt) : 'En curso';
  return {
    ...entity,
    openingBalanceFormatted: fmt.money(entity.openingBalance),
    closingBalanceFormatted: fmt.money(entity.closingBalance),
    expectedBalanceFormatted: fmt.money(entity.expectedBalance),
    differenceFormatted: fmt.money(Math.abs(entity.difference ?? 0)),
    differenceStatusText: differenceText(entity, fmt),
    openedAtFormatted: openTime,
    closedAtFormatted: entity.closedAt ? fmt.time(entity.closedAt) : 'Sesión activa',
    dateFormatted: fmt.date(entity.openedAt),
    openTimeFormatted: openTime,
    closeTimeFormatted: closeTime,
    timeRangeFormatted: entity.closedAt ? `${openTime} — ${closeTime}` : `Desde ${openTime} (En curso)`,
    durationFormatted: fmt.duration(entity.openedAt, entity.closedAt),
    totalSalesFormatted: withLeadingMinus(entity.totalSales, fmt.money),
  };
}

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

/** Lo único que se mueve en un cambio es la diferencia. */
function settlementText({ charged, returned }: CashSessionExchangeEntity, fmt: Formatters): string {
  if (charged > 0) return `Cobrado ${fmt.money(charged)}`;
  if (returned > 0) return `Devuelto ${fmt.money(returned)}`;
  return 'Sin diferencia';
}

const toRefundVM = (refund: CashSessionRefundEntity, fmt: Formatters): CashSessionRefundVM => ({
  ...refund,
  totalRefundedFormatted: `-${fmt.money(refund.totalRefunded)}`,
  createdAtFormatted: fmt.time(refund.createdAt),
});

export function toCashSessionDetailsVM(entity: CashSessionDetailsEntity, fmt: Formatters): CashSessionDetailsVM {
  const { kpis } = entity;
  const returnsTotal = Money.of(kpis.totalRefunds).minus(Money.of(kpis.exchanges.returned)).toNumber();
  const exchangeOfSale = new Map(entity.exchanges.map((exchange) => [exchange.newSaleId, exchange]));
  return {
    session: toCashSessionHeaderVM(entity.session, fmt),
    kpis: {
      ...kpis,
      grossSalesFormatted: fmt.money(kpis.grossSales),
      netSalesFormatted: withLeadingMinus(kpis.netSales, fmt.money),
      cashSalesFormatted: fmt.money(kpis.cashSales),
      cardSalesFormatted: fmt.money(kpis.cardSales),
      totalExpensesFormatted: `-${fmt.money(kpis.totalExpenses)}`,
      totalRefundsFormatted: `-${fmt.money(kpis.totalRefunds)}`,
      cashRefundsFormatted: `-${fmt.money(kpis.cashRefunds)}`,
      methodsFormatted: kpis.methods.map((method) => ({ code: method.code, name: method.name, salesFormatted: fmt.money(method.sales), refundsFormatted: fmt.money(method.refunds) })),
      expensesLabel: plural(kpis.expensesCount, 'salida', 'salidas'),
      refundsLabel: plural(kpis.refundsCount, 'reembolso', 'reembolsos'),
      returnsTotal,
      returnsFormatted: `-${fmt.money(returnsTotal)}`,
      exchangeReturnedFormatted: `-${fmt.money(kpis.exchanges.returned)}`,
    },
    sales: entity.sales.map((sale) => {
      const exchange = exchangeOfSale.get(sale.id);
      return {
        ...sale,
        items: sale.items.map((item) => ({ ...item, priceFormatted: fmt.money(item.price), totalFormatted: fmt.money(item.total) })),
        payments: sale.payments.map((payment) => ({ ...payment, amountFormatted: fmt.money(payment.amount) })),
        createdAtFormatted: fmt.time(sale.createdAt),
        statusLabel: SALE_STATUS_LABEL[sale.status],
        subtotalFormatted: fmt.money(sale.subtotal),
        discountAmountFormatted: fmt.money(sale.discountAmount),
        totalFormatted: fmt.money(sale.total),
        paymentMethodsLabel: [...new Set(sale.payments.map((p) => p.paymentMethodName))].join(' / ') || (exchange ? '—' : 'Efectivo'),
        ...(exchange ? { exchangeNote: settlementText(exchange, fmt) } : {}),
      };
    }),
    expenses: entity.expenses.map((expense) => ({
      ...expense,
      amountFormatted: `-${fmt.money(expense.amount)}`,
      createdAtFormatted: fmt.time(expense.createdAt),
    })),
    exchanges: entity.exchanges.map((exchange) => ({
      ...exchange,
      createdAtFormatted: fmt.time(exchange.createdAt),
      returnedTotalFormatted: fmt.money(exchange.returnedTotal),
      newTotalFormatted: fmt.money(exchange.newTotal),
      settlement: settlementText(exchange, fmt),
    })),
    refunds: entity.refunds.map((refund) => toRefundVM(refund, fmt)),
    returns: plainReturns(entity).map((refund) => toRefundVM(refund, fmt)),
  };
}
