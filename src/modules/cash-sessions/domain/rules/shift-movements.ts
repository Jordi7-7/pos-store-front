import type { CashSessionDetailsEntity, CashSessionRefundEntity } from '../entities/cash-session.entity';

/**
 * Cómo se cuentan los movimientos de un turno. Un cambio de prenda se guarda como una devolución y una venta, pero
 * no es una devolución más, y de las prendas solo cuenta lo que de verdad salió.
 */

/** Las devoluciones que no forman parte de un cambio. */
export function plainReturns(details: Pick<CashSessionDetailsEntity, 'refunds' | 'exchanges'>): CashSessionRefundEntity[] {
  const exchanged = new Set(details.exchanges.map((exchange) => exchange.refundId));
  return details.refunds.filter((refund) => !exchanged.has(refund.id));
}

export interface ProductMovement {
  sku: string;
  name: string;
  attributeValues: string[];
  quantity: number;
  subtotal: number;
  discount: number;
  total: number;
}

const cents = (amount: number): number => Math.round(amount * 100) / 100;

/**
 * Productos del turno por SKU: lo vendido menos lo que volvió en un cambio. Quien cambia una talla M por una L deja
 * una L vendida y ninguna M de más; si la M era de un turno anterior, aquí aparece con cantidad negativa.
 */
export function netProducts(details: Pick<CashSessionDetailsEntity, 'sales' | 'refunds' | 'exchanges'>): ProductMovement[] {
  const bySku = new Map<string, ProductMovement>();
  const entry = (sku: string, name: string, attributeValues: string[]) => {
    const found = bySku.get(sku) ?? { sku, name, attributeValues, quantity: 0, subtotal: 0, discount: 0, total: 0 };
    bySku.set(sku, found);
    return found;
  };

  for (const sale of details.sales) {
    for (const item of sale.items) {
      const product = entry(item.sku || 'N/A', item.productName, item.attributeValues);
      product.quantity += item.quantity;
      product.subtotal = cents(product.subtotal + item.subtotal);
      product.discount = cents(product.discount + item.discountAmount + item.globalDiscountAmount);
      product.total = cents(product.total + item.total);
    }
  }

  const exchanged = new Set(details.exchanges.map((exchange) => exchange.refundId));
  for (const refund of details.refunds.filter((candidate) => exchanged.has(candidate.id))) {
    for (const item of refund.items) {
      const product = entry(item.sku || 'N/A', item.name, []);
      product.quantity -= item.quantity;
      product.subtotal = cents(product.subtotal - item.amount);
      product.total = cents(product.total - item.amount);
    }
  }

  return [...bySku.values()].filter((product) => product.quantity !== 0 || product.total !== 0);
}
