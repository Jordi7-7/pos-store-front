import { useState } from 'react';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import type { CashSessionDetailsEntity } from '../../domain/entities/cash-session.entity';
import type { CashSessionDetailsVM, CashSessionSaleVM } from '../view-models/cash-session.vm';
import { toast } from 'sonner';
import { buildClosingTicketData } from '../../domain/rules/closing-ticket';
import { buildExchangeTicketData } from '../../domain/rules/exchange-ticket';
import type { ClosingTicketData, TicketExchangeData, TicketSaleData } from '@/modules/printing/domain/entities/ticket';

/** Reimpresión desde la auditoría: ticket de una venta, comprobante de un cambio o corte Z del turno consultado. */
export function useAuditReprint(details: CashSessionDetailsVM | null, entity: CashSessionDetailsEntity | null) {
  const fmt = useFormatters();
  const [saleTicket, setSaleTicket] = useState<TicketSaleData | null>(null);
  const [exchangeTicket, setExchangeTicket] = useState<TicketExchangeData | null>(null);
  const [closingTicket, setClosingTicket] = useState<ClosingTicketData | null>(null);

  const printSale = (sale: CashSessionSaleVM) => {
    if (!details) return;
    setSaleTicket({
      invoiceNumber: sale.invoiceNumber,
      // `createdAtFormatted` es solo la hora (para la lista del turno); el ticket necesita también la fecha
      createdAt: fmt.dateTime(sale.createdAt),
      branchName: details.session.branchName,
      branchAddress: details.session.branchAddress,
      clientName: sale.customerName,
      clientIdentity: sale.customerIdentity,
      items: sale.items.map((item) => ({
        variantId: item.variantId,
        variantSku: item.sku,
        productName: item.productName,
        combinationText: item.combinationText,
        quantity: item.quantity,
        price: item.price,
        lineDiscount: item.discountAmount,
      })),
      subtotal: sale.subtotal,
      itemsDiscountAmount: sale.itemsDiscountAmount,
      globalDiscountAmount: sale.globalDiscountAmount,
      discountAmount: sale.discountAmount,
      total: sale.total,
      userName: sale.userName,
    });
  };

  const printExchange = (exchangeId: string) => {
    const exchange = entity?.exchanges.find((candidate) => candidate.id === exchangeId);
    if (!entity || !exchange) return;
    const ticket = buildExchangeTicketData(entity, exchange, fmt.dateTime(exchange.createdAt));
    if (ticket) setExchangeTicket(ticket);
    else toast.error('Este turno no trae el detalle completo del cambio para reimprimirlo.');
  };

  const printSession = () => {
    if (entity) setClosingTicket(buildClosingTicketData(entity));
  };

  return {
    saleTicket,
    exchangeTicket,
    closingTicket,
    printSale,
    printExchange,
    printSession,
    closeSaleTicket: () => setSaleTicket(null),
    closeExchangeTicket: () => setExchangeTicket(null),
    closeClosingTicket: () => setClosingTicket(null),
  };
}
