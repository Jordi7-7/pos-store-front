import type { SaleUnits } from '@/shared/domain/rules/sale-outcome';
import type { ExchangeReceiptDTO } from './exchange.dto';

export interface SaleItemDTO {
  variantId: string;
  quantity: number;
  price: number;
  discountType?: string;
  discountRate?: number;
  discountAmount?: number;
}

export interface SalePaymentDTO {
  id?: string;
  paymentMethod: string;
  paymentMethodName?: string;
  paymentMethodType?: string;
  referenceNumber?: string | null;
  amount: number;
}

export interface PaginatedSaleSummaryDTO {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  total: number;
  discountAmount: number;
  status: string;
  customer?: { id?: string; name?: string } | null;
  branch?: { id?: string; name?: string } | null;
  units?: SaleUnits;
  fromExchange?: boolean;
}

export interface PaginatedSalesDTO {
  data: PaginatedSaleSummaryDTO[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface SaleDetailItemDTO {
  saleItemId: string;
  variantId: string;
  productName: string;
  sku: string;
  attributes: string;
  quantity: number;
  refundedQty: number;
  exchangedQty?: number;
  refundableQty: number;
  price: number;
  cost: number;
  discountAmount: number;
  lineTotal: number;
}

export interface SaleRefundDTO {
  id: string;
  createdAt: string;
  reason: string;
  totalRefunded: number;
  paymentMethod?: string;
  paymentMethodName?: string;
  paymentMethodType?: string;
  items: Array<{
    id: string;
    variantId: string;
    sku: string;
    productName: string;
    quantity: number;
    priceRefunded: number;
  }>;
}

export interface SaleDetailDTO {
  units?: SaleUnits;
  fromExchange?: boolean;
  /** Un servidor anterior no lo manda. */
  exchanges?: ExchangeReceiptDTO[];
  id: string;
  invoiceNumber: string;
  total: number;
  subtotal: number;
  discountAmount: number;
  itemsDiscountAmount?: number;
  globalDiscountAmount?: number;
  status: string;
  branch?: { id: string; name: string; address?: string } | null;
  customer?: { id: string; name: string } | null;
  user?: { id: string; name: string } | null;
  createdAt: string;
  items: SaleDetailItemDTO[];
  payments: SalePaymentDTO[];
  refunds: SaleRefundDTO[];
}
