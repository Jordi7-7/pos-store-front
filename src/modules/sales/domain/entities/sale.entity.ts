import type { RecordedPaymentMethod } from '@/shared/domain/enums/payments';
import { SaleStatus } from '../enums';
import type { ExchangeReceiptEntity } from './exchange.entity';

/** Entidades de venta: solo datos del negocio. El formato de pantalla vive en `presentation/view-models`. */

export interface SaleSummaryEntity {
  id: string;
  invoiceNumber: string;
  createdAt: Date;
  total: number;
  discountAmount: number;
  status: SaleStatus;
  customerName: string;
  branchName: string;
}

export interface SaleDetailItemEntity {
  saleItemId: string;
  variantId: string;
  productName: string;
  sku: string;
  attributes: string;
  quantity: number;
  refundedQty: number;
  refundableQty: number;
  price: number;
  cost: number;
  discountAmount: number;
  lineTotal: number;
}

export interface SalePaymentEntity extends RecordedPaymentMethod {
  id?: string;
  referenceNumber?: string;
  amount: number;
}

export interface SaleRefundItemEntity {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  quantity: number;
  priceRefunded: number;
}

/** Una devolución; el método es por donde se devolvió el dinero. */
export interface SaleRefundEntity extends RecordedPaymentMethod {
  id: string;
  createdAt: Date;
  reason: string;
  totalRefunded: number;
  items: SaleRefundItemEntity[];
}

export interface SaleDetailEntity {
  id: string;
  invoiceNumber: string;
  createdAt: Date;
  total: number;
  subtotal: number;
  discountAmount: number;
  itemsDiscountAmount?: number;
  globalDiscountAmount?: number;
  status: SaleStatus;
  branchName: string;
  branchAddress?: string;
  customerId?: string;
  customerName: string;
  customerIdentity?: string;
  userName: string;
  items: SaleDetailItemEntity[];
  payments: SalePaymentEntity[];
  refunds: SaleRefundEntity[];
  /** Cambios en los que aparece: el que creó esta venta y los que devolvieron prendas de ella. */
  exchanges: ExchangeReceiptEntity[];
  totalPieces: number;
}
