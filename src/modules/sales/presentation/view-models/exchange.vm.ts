import type { Formatters } from '@/shared/presentation/formatting/formatters';
import type { TicketExchangeData } from '../../../printing/domain/entities/ticket';
import type { ExchangeReceiptEntity } from '../../domain/entities/exchange.entity';

/** Datos del comprobante de un cambio (la fecha ya en el formato de la tienda). */
export const toExchangeTicketData = (exchange: ExchangeReceiptEntity, fmt: Formatters): TicketExchangeData => ({
  branchName: exchange.branchName || 'Sucursal Principal',
  branchAddress: exchange.branchAddress,
  createdAt: fmt.dateTime(exchange.createdAt),
  userName: exchange.userName,
  clientName: exchange.customerName,
  originalInvoiceNumber: exchange.originalSale.invoiceNumber,
  newInvoiceNumber: exchange.newSale.invoiceNumber,
  returned: exchange.returned,
  returnedTotal: exchange.returnedTotal,
  taken: exchange.taken.map(({ sku, productName, quantity, price, discountAmount }) => ({ sku, productName, quantity, price, lineDiscount: discountAmount })),
  newTotal: exchange.newTotal,
  difference: exchange.difference,
});
