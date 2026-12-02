import React from 'react';
import { Printer } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { CashSessionExchangeVM } from '../../view-models/cash-session.vm';

/** Los cambios de prenda del turno: de qué venta vienen, cuál se hizo y lo que se movió. */
export const ExchangesTable: React.FC<{ exchanges: CashSessionExchangeVM[]; onPrint: (exchangeId: string) => void }> = ({ exchanges, onPrint }) => (
  <Table>
    <TableHeader>
      <TableRow className="text-xs font-bold bg-muted/20">
        <TableHead className="py-3 px-4">Hora</TableHead>
        <TableHead className="py-3 px-4">Venta original</TableHead>
        <TableHead className="py-3 px-4">Venta nueva</TableHead>
        <TableHead className="py-3 px-4">Procesado por</TableHead>
        <TableHead className="py-3 px-4 text-right">Devolvió</TableHead>
        <TableHead className="py-3 px-4 text-right">Se llevó</TableHead>
        <TableHead className="py-3 px-4 text-right">Resultado</TableHead>
        <TableHead className="py-3 px-4 text-center">Acciones</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {exchanges.map((exchange) => (
        <TableRow key={exchange.id} className="text-xs hover:bg-muted/10 transition-colors">
          <TableCell className="py-3 px-4 text-neutral font-medium">{exchange.createdAtFormatted}</TableCell>
          <TableCell className="py-3 px-4 font-mono font-bold text-primary">{exchange.originalInvoiceNumber}</TableCell>
          <TableCell className="py-3 px-4 font-mono font-bold text-primary">{exchange.newInvoiceNumber}</TableCell>
          <TableCell className="py-3 px-4 text-secondary">{exchange.userName}</TableCell>
          <TableCell className="py-3 px-4 text-right font-mono text-secondary">{exchange.returnedTotalFormatted}</TableCell>
          <TableCell className="py-3 px-4 text-right font-mono text-secondary">{exchange.newTotalFormatted}</TableCell>
          <TableCell className="py-3 px-4 text-right font-mono font-bold text-indigo-600">{exchange.settlement}</TableCell>
          <TableCell className="py-3 px-4 text-center">
            <button
              type="button"
              onClick={() => onPrint(exchange.id)}
              title="Reimprimir comprobante de cambio"
              aria-label={`Reimprimir el comprobante del cambio ${exchange.newInvoiceNumber}`}
              className="inline-flex items-center justify-center p-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);
