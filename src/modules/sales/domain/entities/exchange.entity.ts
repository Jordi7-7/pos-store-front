/** Cambios de prenda. Los importes los calcula el servidor. */

export interface ExchangeQuoteLineEntity {
  variantId: string;
  quantity: number;
  price: number;
  discountAmount: number;
  total: number;
  /** Es el mismo producto que uno devuelto: cuesta lo que se pagó por él. */
  keepsPaidPrice: boolean;
}

/** Lo que costaría un cambio antes de confirmarlo. */
export interface ExchangeQuoteEntity {
  lines: ExchangeQuoteLineEntity[];
  returnedTotal: number;
  newTotal: number;
  /** Positiva: el cliente paga. Negativa: se le devuelve. */
  difference: number;
}

export interface ExchangeSaleRef {
  id: string;
  invoiceNumber: string;
}

export interface ExchangeReceiptItemEntity {
  sku: string;
  productName: string;
  quantity: number;
}

/** Un cambio ya registrado: une la venta de la que viene y la venta de lo que se llevó. */
export interface ExchangeReceiptEntity {
  id: string;
  createdAt: Date;
  branchName: string;
  branchAddress: string;
  userName: string;
  customerName: string;
  /** La devolución de este cambio. */
  refundId: string;
  originalSale: ExchangeSaleRef;
  newSale: ExchangeSaleRef;
  returned: Array<ExchangeReceiptItemEntity & { amount: number }>;
  returnedTotal: number;
  taken: Array<ExchangeReceiptItemEntity & { price: number; discountAmount: number; total: number }>;
  newTotal: number;
  difference: number;
}
