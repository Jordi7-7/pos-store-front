/** Huella del contenido de la venta (todo menos la propia clave). */
export function checkoutFingerprint(sale: {
  branchId: string;
  cashSessionId: string;
  customerId?: string;
  discountAmount?: number;
  items: ReadonlyArray<{ variantId: string; quantity: number; price: number; discountAmount?: number }>;
  payments: ReadonlyArray<{ paymentMethod: string; amount: number; referenceNumber?: string }>;
}): string {
  return JSON.stringify([
    sale.branchId,
    sale.cashSessionId,
    sale.customerId ?? null,
    sale.discountAmount ?? 0,
    sale.items.map((i) => [i.variantId, i.quantity, i.price, i.discountAmount ?? 0]),
    sale.payments.map((p) => [p.paymentMethod, p.amount, p.referenceNumber ?? null]),
  ]);
}
