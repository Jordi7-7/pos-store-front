import React, { useState } from 'react';
import { ArrowLeftRight, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import { ExchangeTicketModal } from '../../../printing/presentation/components/ExchangeTicketModal';
import type { ExchangeReceiptEntity } from '../../domain/entities/exchange.entity';
import { toExchangeTicketData } from '../view-models/exchange.vm';

interface SaleExchangesProps {
  saleId: string;
  exchanges: ExchangeReceiptEntity[];
  tenantRuc?: string;
}

/** Los cambios en los que aparece una venta: de dónde viene y por cuál se cambió, con su comprobante. */
export const SaleExchanges: React.FC<SaleExchangesProps> = ({ saleId, exchanges, tenantRuc }) => {
  const fmt = useFormatters();
  const [printing, setPrinting] = useState<ExchangeReceiptEntity | null>(null);

  const describe = (exchange: ExchangeReceiptEntity) =>
    exchange.newSale.id === saleId ? `Esta venta viene de un cambio de la venta ${exchange.originalSale.invoiceNumber}` : `Se cambió por la venta ${exchange.newSale.invoiceNumber}`;
  const settlement = ({ difference }: ExchangeReceiptEntity) =>
    difference > 0 ? `El cliente pagó ${fmt.money(difference)}` : difference < 0 ? `Se devolvieron ${fmt.money(-difference)}` : 'Sin diferencia';

  return (
    <section aria-label="Cambios" className="space-y-3">
      <h3 className="text-sm font-semibold text-secondary">Cambios</h3>
      <ul className="space-y-2">
        {exchanges.map((exchange) => (
          <li key={exchange.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-card border-l-2 border-l-indigo-400 p-3.5">
            <div className="flex min-w-0 items-start gap-2.5">
              <ArrowLeftRight className="mt-0.5 size-4 shrink-0 text-indigo-500" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-secondary">{describe(exchange)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {fmt.dateTime(exchange.createdAt)} · {settlement(exchange)}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setPrinting(exchange)} className="cursor-pointer gap-2">
              <Printer className="size-4" />
              Comprobante de cambio
            </Button>
          </li>
        ))}
      </ul>
      {printing && <ExchangeTicketModal exchange={toExchangeTicketData(printing, fmt)} onClose={() => setPrinting(null)} tenantRuc={tenantRuc} />}
    </section>
  );
};
