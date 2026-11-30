import type { SaleUnits } from '@/shared/domain/rules/sale-outcome';
import { CashSessionStatus, CashSessionDifferenceStatus } from '../enums';
import { SaleStatus, type PaymentMethodType, type RecordedPaymentMethod } from '@/shared/domain/enums/payments';

/**
 * Entidades del turno de caja: solo datos del negocio (números, fechas ISO, enums). Cómo se
 * muestran (moneda, idioma, zona horaria, textos) lo decide la capa de presentación con los
 * view-models de `presentation/view-models`.
 */

export interface CashSessionHeaderEntity {
  id: string;
  branchId?: string;
  userId?: string;
  openingBalance: number;
  closingBalance: number | null;
  expectedBalance: number | null;
  difference: number | null;
  differenceStatus: CashSessionDifferenceStatus;
  status: CashSessionStatus;
  isClosed: boolean;
  openedAt: string;
  closedAt: string | null;
  openedByName: string;
  branchName: string;
  branchAddress: string;
  cashRegisterName: string;
  cashRegisterCode: string;
  totalSales: number;
}

/** Lo cobrado y lo devuelto con un método en el turno. */
export interface SessionMethodTotal {
  code: string;
  name: string;
  type: PaymentMethodType;
  sales: number;
  refunds: number;
}

export interface SessionKPIsEntity {
  grossSales: number;
  netSales: number;
  cashSales: number;
  cardSales: number;
  totalExpenses: number;
  totalRefunds: number;
  /** Lo devuelto en efectivo: lo único que sale de la caja. */
  cashRefunds: number;
  methods: SessionMethodTotal[];
  /** Ventas y devoluciones del turno, sin contar los cambios de prenda. */
  salesCount: number;
  expensesCount: number;
  refundsCount: number;
  /** De los cambios: cuántos fueron, lo que los clientes pagaron encima y lo que se les devolvió. */
  exchanges: { count: number; charged: number; returned: number };
}

export interface CashSessionSaleItemEntity {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  combinationText: string;
  /** Valores de atributos de la variante (talla, color…), en orden. */
  attributeValues: string[];
  quantity: number;
  price: number;
  /** Importe bruto de la línea (precio × cantidad). */
  subtotal: number;
  discountAmount: number;
  globalDiscountAmount: number;
  /** Lo que se cobró por la línea (neto, tras el descuento global). */
  total: number;
}

export interface CashSessionSalePaymentEntity extends RecordedPaymentMethod {
  id: string;
  referenceNumber?: string;
  amount: number;
}

export interface CashSessionSaleEntity {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  userName: string;
  customerName: string;
  customerIdentity: string;
  totalItems: number;
  status: SaleStatus;
  subtotal: number;
  discountAmount: number;
  itemsDiscountAmount: number;
  globalDiscountAmount: number;
  total: number;
  payments: CashSessionSalePaymentEntity[];
  items: CashSessionSaleItemEntity[];
  /** Qué pasó con sus prendas y si nació de un cambio; un servidor anterior no lo dice. */
  units?: SaleUnits;
  fromExchange?: boolean;
}

export interface CashSessionExpenseEntity {
  id: string;
  description: string;
  amount: number;
  createdAt: string;
  userName: string;
  category: string;
}

export interface CashSessionRefundItemEntity {
  name: string;
  sku: string;
  quantity: number;
  /** Lo devuelto por estas unidades. */
  amount: number;
}

/** Un cambio de prenda del turno: la venta de la que viene y la de lo que se llevó (con su venta y su devolución en las listas). */
export interface CashSessionExchangeEntity {
  id: string;
  createdAt: string;
  userName: string;
  originalInvoiceNumber: string;
  newInvoiceNumber: string;
  newSaleId: string;
  refundId: string;
  returnedTotal: number;
  newTotal: number;
  charged: number;
  returned: number;
}

/** Una devolución; el método es por donde se devolvió el dinero. */
export interface CashSessionRefundEntity extends RecordedPaymentMethod {
  id: string;
  reason: string;
  items: CashSessionRefundItemEntity[];
  totalRefunded: number;
  createdAt: string;
  userName: string;
  invoiceNumber: string;
}

export interface CashSessionDetailsEntity {
  session: CashSessionHeaderEntity;
  kpis: SessionKPIsEntity;
  sales: CashSessionSaleEntity[];
  expenses: CashSessionExpenseEntity[];
  refunds: CashSessionRefundEntity[];
  exchanges: CashSessionExchangeEntity[];
}

/** Turno abierto del usuario en una sucursal: lo que el POS necesita para vender. */
export interface ActiveCashSessionEntity {
  id: string;
  branchId?: string;
  cashRegisterId?: string;
  cashRegisterName?: string;
  openingBalance: number;
  openedAt: string;
  status: CashSessionStatus;
  openedByName?: string;
}
