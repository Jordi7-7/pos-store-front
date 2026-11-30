import type { ExchangeReceiptEntity } from '../../domain/entities/exchange.entity';

/** El comprobante tal como llega: la fecha como texto y los folios pueden faltar en datos antiguos. */
export type ExchangeReceiptDTO = Omit<ExchangeReceiptEntity, 'createdAt' | 'originalSale' | 'newSale'> & {
  createdAt: string;
  originalSale: { id: string; invoiceNumber: string | null };
  newSale: { id: string; invoiceNumber: string | null };
};
