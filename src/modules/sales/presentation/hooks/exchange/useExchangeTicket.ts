import { useState } from 'react';
import { toast } from 'sonner';
import { useTenant } from '@/modules/auth/presentation/hooks/useSession';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import type { TicketExchangeData } from '../../../../printing/domain/entities/ticket';
import { ticketPrinter } from '@/modules/printing/infrastructure/dependencies';
import { useTicketFormat } from '../../../../printing/presentation/hooks/useTicketFormat';
import type { ExchangeReceiptEntity } from '../../../domain/entities/exchange.entity';
import { toExchangeTicketData } from '../../view-models/exchange.vm';

/** El comprobante tras un cambio: directo por USB si hay impresora configurada; si no, vista previa. */
export function useExchangeTicket() {
  const tenant = useTenant();
  const fmt = useFormatters();
  const ticketFormat = useTicketFormat();
  const [preview, setPreview] = useState<TicketExchangeData | null>(null);

  const printExchange = async (receipt: ExchangeReceiptEntity) => {
    const ticket = toExchangeTicketData(receipt, fmt);
    if (!(await ticketPrinter.isConfigured())) {
      setPreview(ticket);
      return;
    }
    try {
      await ticketPrinter.printExchangeTicket(ticket, { tenantRuc: tenant?.ruc, format: ticketFormat });
      toast.success('Comprobante de cambio impreso.');
    } catch (printError) {
      console.error('Error al imprimir el comprobante de cambio:', printError);
      toast.error('Error al imprimir por USB. Abriendo vista previa.');
      setPreview(ticket);
    }
  };

  return { preview, printExchange, closePreview: () => setPreview(null) };
}
