import { Money } from '@/shared/domain/value-objects/money';
import { expectedCashBalance } from './cash-closing';
import { netProducts } from './shift-movements';
import type { CashSessionDetailsEntity } from '../entities/cash-session.entity';

export interface ProductSummaryItem {
  sku: string;
  name: string;
  quantity: number;
  total: number;
}

export interface ClosingSummary {
  openingBalance: number;
  cashSales: number;
  /** Lo cobrado y devuelto con cada método. */
  methods: CashSessionDetailsEntity['kpis']['methods'];
  expensesTotal: number;
  /** Lo devuelto en devoluciones (sin los cambios). */
  refundsTotal: number;
  /** Cambios de prenda del turno y lo devuelto en ellos. */
  exchangesCount: number;
  exchangeReturned: number;
  /** Lo devuelto en efectivo: lo único que sale de la caja. */
  cashRefunds: number;
  netSales: number;
  /** Efectivo que debería haber en el cajón. */
  expectedCash: number;
  salesCount: number;
  avgTicket: number;
  productsSummary: ProductSummaryItem[];
  totalPieces: number;
}

/** Productos del turno, agrupados por SKU, con lo realmente cobrado por cada uno. */
export function summarizeProducts(details: CashSessionDetailsEntity | null): ProductSummaryItem[] {
  if (!details) return [];
  return netProducts(details).map(({ sku, name, attributeValues, quantity, total }) => {
    const attributes = attributeValues.join(' · ');
    return { sku, name: attributes ? `${name} (${attributes})` : name, quantity, total };
  });
}

/**
 * Cifras del cierre a partir del resumen del servidor (la fuente de verdad: coincide con el corte Z).
 * El efectivo esperado de un turno aún abierto se calcula con la regla del arqueo.
 */
export function buildClosingSummary(details: CashSessionDetailsEntity | null, fallbackOpeningBalance = 0): ClosingSummary {
  const kpis = details?.kpis;
  const session = details?.session;

  const openingBalance = session?.openingBalance ?? fallbackOpeningBalance;
  const cashSales = kpis?.cashSales ?? 0;
  const expensesTotal = kpis?.totalExpenses ?? 0;
  const exchangeReturned = kpis?.exchanges.returned ?? 0;
  const refundsTotal = Money.of(kpis?.totalRefunds ?? 0).minus(Money.of(exchangeReturned)).toNumber();
  const cashRefunds = kpis?.cashRefunds ?? 0;
  const netSales = kpis?.netSales ?? 0;
  const salesCount = kpis?.salesCount ?? details?.sales.length ?? 0;
  const productsSummary = summarizeProducts(details);

  return {
    openingBalance,
    cashSales,
    methods: kpis?.methods ?? [],
    expensesTotal,
    refundsTotal,
    exchangesCount: kpis?.exchanges.count ?? 0,
    exchangeReturned,
    cashRefunds,
    netSales,
    expectedCash: session?.expectedBalance ?? expectedCashBalance({ openingBalance, cashSales, expenses: expensesTotal, refunds: cashRefunds }),
    salesCount,
    // El neto puede ser negativo (se devolvió más de lo vendido); un promedio por ticket negativo no dice nada
    avgTicket: salesCount > 0 ? Math.max(0, netSales) / salesCount : 0,
    productsSummary,
    totalPieces: productsSummary.reduce((sum, p) => sum + p.quantity, 0),
  };
}
