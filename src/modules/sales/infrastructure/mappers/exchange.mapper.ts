import type { ExchangeReceiptEntity, ExchangeSaleRef } from '../../domain/entities/exchange.entity';
import type { ExchangeReceiptDTO } from '../dtos/exchange.dto';

const toSaleRef = (sale: ExchangeReceiptDTO['originalSale']): ExchangeSaleRef => ({ id: sale.id, invoiceNumber: sale.invoiceNumber || 'S/N' });

export const toExchangeReceiptEntity = (dto: ExchangeReceiptDTO): ExchangeReceiptEntity => ({
  ...dto,
  createdAt: new Date(dto.createdAt),
  originalSale: toSaleRef(dto.originalSale),
  newSale: toSaleRef(dto.newSale),
});
