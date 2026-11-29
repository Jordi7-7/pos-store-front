import { useState } from 'react';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import type { CashSessionDetailsEntity } from '../../domain/entities/cash-session.entity';
import type { CashSessionDetailsVM, CashSessionSaleVM } from '../view-models/cash-session.vm';
import { buildClosingTicketData } from '../../domain/rules/closing-ticket';
import type { ClosingTicketData, TicketSaleData } from '@/modules/printing/domain/entities/ticket';

/** Reimpresión desde la auditoría: ticket de una venta o corte Z del turno consultado. */
export function useAuditReprint(details: CashSessionDetailsVM | null, entity: CashSessionDetailsEntity | null) {
  const fmt = useFormatters();
  const [saleTicket, setSaleTicket] = useState<TicketSaleData | null>(null);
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
        discountAmount: item.discountAmount,
      })),
      subtotal: sale.subtotal,
      itemsDiscountAmount: sale.itemsDiscountAmount,
      globalDiscountAmount: sale.globalDiscountAmount,
      discountAmount: sale.discountAmount,
      total: sale.total,
      userName: sale.userName,
    });
  };

  const printSession = () => {
    if (entity) setClosingTicket(buildClosingTicketData(entity));
  };

  return {
    saleTicket,
    closingTicket,
    printSale,
    printSession,
    closeSaleTicket: () => setSaleTicket(null),
    closeClosingTicket: () => setClosingTicket(null),
  };
}
