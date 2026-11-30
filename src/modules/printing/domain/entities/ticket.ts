import type { PaymentMethodType } from '@/shared/domain/enums/payments';

/** Datos de un ticket de venta: lo que se imprime, sin importar cómo se dibuje. */
export interface TicketSaleItem {
  variantId?: string;
  variantSku?: string;
  productName: string;
  combinationText?: string;
  quantity: number;
  price: number;
  /** Descuento de toda la línea (no por unidad), como lo guarda el servidor. */
  lineDiscount?: number;
}

/** Comprobante de un cambio de prenda. */
export interface TicketExchangeData {
  branchName: string;
  branchAddress?: string;
  createdAt: string;
  userName: string;
  clientName: string;
  originalInvoiceNumber: string;
  newInvoiceNumber: string;
  returned: Array<{ sku: string; productName: string; quantity: number; amount: number }>;
  returnedTotal: number;
  taken: Array<{ sku: string; productName: string; quantity: number; price: number; lineDiscount: number }>;
  newTotal: number;
  /** Positiva: el cliente pagó. Negativa: se le devolvió. */
  difference: number;
}

export interface TicketSaleData {
  invoiceNumber: string;
  createdAt: string;
  branchName: string;
  branchAddress?: string;
  clientName: string;
  clientIdentity?: string;
  items: TicketSaleItem[];
  subtotal?: number;
  itemsDiscountAmount?: number;
  globalDiscountAmount?: number;
  discountAmount?: number;
  total: number;
  userName?: string;
}

/** Cómo se escriben los importes en un ticket: moneda e idioma de la tienda (nunca valores fijos). */
export interface TicketFormat {
  currencyCode: string;
  locale: string;
}

/** Datos del corte de caja (Z al cerrar, X en un arqueo parcial): lo que se imprime, sin importar cómo se dibuje. */
export interface ClosingTicketData {
  id: string;
  openedAt: string;
  closedAt?: string;
  openingBalance: number;
  closingBalance: number;
  expectedBalance: number;
  salesTotal: number;
  salesSubtotal?: number;
  discountsTotal?: number;
  expensesTotal: number;
  /** Lo devuelto en devoluciones del turno (sin los cambios). */
  refundsTotal?: number;
  exchangesCount?: number;
  /** Lo devuelto a clientes en cambios de prenda. */
  exchangeReturnedTotal?: number;
  /** Lo devuelto en efectivo: lo único que salió de la caja. */
  cashRefundsTotal?: number;
  cashSales?: number;
  /** Lo cobrado con cada método. */
  methodSales: { name: string; type: PaymentMethodType; amount: number }[];
  salesCount?: number;
  totalPieces?: number;
  cashRegisterName?: string;
  expensesList: { description: string; amount: number; createdAt: string }[];
  productsList: {
    sku: string;
    name: string;
    quantity: number;
    price?: number;
    subtotal?: number;
    discount?: number;
    total: number;
  }[];
  refundsList: { id: string; reason: string; items: { name: string; sku: string; quantity: number }[] }[];
  salesList: { invoiceNumber: string; createdAt: string; total: number; paymentMethods: string[] }[];
  userName?: string;
  branchName?: string;
  branchAddress?: string;
  /** Turno cerrado (corte Z) o abierto (corte X, arqueo parcial). */
  isClosed: boolean;
}
