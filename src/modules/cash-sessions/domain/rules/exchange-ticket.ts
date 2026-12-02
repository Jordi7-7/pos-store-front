import type { TicketExchangeData } from '@/modules/printing/domain/entities/ticket';
import type { CashSessionDetailsEntity, CashSessionExchangeEntity } from '../entities/cash-session.entity';

/**
 * Comprobante de un cambio del turno, a partir del resumen: lo que se llevó sale de la venta nueva y lo que devolvió, de la
 * devolución del cambio. `null` si el resumen no trae alguna de las dos (un servidor anterior) y no se puede armar completo.
 */
export function buildExchangeTicketData(details: CashSessionDetailsEntity, exchange: CashSessionExchangeEntity, createdAt: string): TicketExchangeData | null {
  const newSale = details.sales.find((sale) => sale.id === exchange.newSaleId);
  const refund = details.refunds.find((candidate) => candidate.id === exchange.refundId);
  if (!newSale || !refund) return null;

  return {
    branchName: details.session.branchName || 'Sucursal Principal',
    branchAddress: details.session.branchAddress,
    createdAt,
    userName: exchange.userName,
    clientName: newSale.customerName,
    originalInvoiceNumber: exchange.originalInvoiceNumber,
    newInvoiceNumber: exchange.newInvoiceNumber,
    returned: refund.items.map(({ sku, name, quantity, amount }) => ({ sku, productName: name, quantity, amount })),
    returnedTotal: exchange.returnedTotal,
    taken: newSale.items.map(({ sku, productName, quantity, price, discountAmount }) => ({ sku, productName, quantity, price, lineDiscount: discountAmount })),
    newTotal: exchange.newTotal,
    // Positiva: el cliente pagó. Negativa: se le devolvió.
    difference: exchange.charged > 0 ? exchange.charged : exchange.returned > 0 ? -exchange.returned : 0,
  };
}
