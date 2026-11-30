import { apiClient } from '@/lib/apiClient';
import type {
  CreateExchangeInput,
  ExchangeContentInput,
  ProcessRefundInput,
  ProcessSaleInput,
  SaleReceipt,
  SalesPage,
  SalesQuery,
  SalesRepository,
} from '../../application/ports/sales.repository';
import type { ExchangeQuoteEntity, ExchangeReceiptEntity } from '../../domain/entities/exchange.entity';
import type { SaleDetailEntity } from '../../domain/entities/sale.entity';
import type { PaginatedSalesDTO, SaleDetailDTO } from '../dtos/sales.dto';
import type { ExchangeReceiptDTO } from '../dtos/exchange.dto';
import { toExchangeReceiptEntity } from '../mappers/exchange.mapper';
import { toSaleDetailEntity, toSaleSummaryEntities } from '../mappers/sale.mapper';

/** Ventas por HTTP: convierte las respuestas (DTO) en entidades del dominio. */
export class SalesHttpRepository implements SalesRepository {
  async processSale(input: ProcessSaleInput): Promise<SaleReceipt> {
    return apiClient.post<SaleReceipt>('/sales', input);
  }

  async list(query: SalesQuery): Promise<SalesPage> {
    const params = new URLSearchParams();
    if (query.startDate) params.set('startDate', query.startDate);
    if (query.endDate) params.set('endDate', query.endDate);
    if (query.branchId) params.set('branchId', query.branchId);
    if (query.paymentMethod) params.set('paymentMethod', query.paymentMethod);
    params.set('page', String(query.page || 1));
    params.set('limit', String(query.limit || 10));
    const response = await apiClient.get<PaginatedSalesDTO>(`/sales/paginated?${params.toString()}`);
    return { items: toSaleSummaryEntities(response.data), meta: response.meta };
  }

  async getByInvoice(invoiceNumber: string): Promise<SaleDetailEntity> {
    return toSaleDetailEntity(await apiClient.get<SaleDetailDTO>(`/sales/invoice/${encodeURIComponent(invoiceNumber)}`));
  }

  async processRefund(input: ProcessRefundInput): Promise<void> {
    await apiClient.post('/sales/refunds', input);
  }

  async quoteExchange(input: ExchangeContentInput): Promise<ExchangeQuoteEntity> {
    return apiClient.post<ExchangeQuoteEntity>('/sales/exchanges/quote', input);
  }

  async createExchange(input: CreateExchangeInput): Promise<ExchangeReceiptEntity> {
    return toExchangeReceiptEntity(await apiClient.post<ExchangeReceiptDTO>('/sales/exchanges', input));
  }
}
