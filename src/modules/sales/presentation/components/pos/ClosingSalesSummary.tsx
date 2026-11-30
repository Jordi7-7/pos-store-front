import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { formatMoney } from '@/modules/auth/presentation/hooks/useSession';
import { withLeadingMinus } from '@/shared/domain/rules/format-money';
import type { ClosingSummary } from '@/modules/cash-sessions/domain/rules/closing-summary';

/** Resumen general de ventas del turno. */
interface ClosingSalesSummaryProps {
  summary: ClosingSummary;
}

export const ClosingSalesSummary: React.FC<ClosingSalesSummaryProps> = ({ summary: { methods, refundsTotal, exchangesCount, exchangeReturned, netSales, salesCount, avgTicket, totalPieces } }) => {
  return (
    <div className="bg-bg-dark/60 border border-border-card p-3 rounded-xl space-y-2 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-1.5 border-b border-border-card/60">
 <span className="text-xs font-bold text-secondary flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
            Resumen General Ventas
          </span>
          <span className="text-xs font-bold text-neutral">Comercial</span>
        </div>

        <div className="mt-2 space-y-1 font-mono text-xs leading-tight">
          <div className="flex justify-between text-neutral">
            <span>Tickets Emitidos:</span>
            <span className="text-secondary font-semibold">{salesCount}</span>
          </div>
          {exchangesCount > 0 && (
            <div className="flex justify-between text-indigo-600">
              <span>Cambios de Prenda:</span>
              <span className="font-semibold">{exchangesCount}</span>
            </div>
          )}
          <div className="flex justify-between text-neutral">
            <span>Piezas Vendidas:</span>
            <span className="text-secondary font-semibold">{totalPieces}</span>
          </div>
          <div className="flex justify-between text-neutral">
            <span>Ticket Promedio:</span>
            <span className="text-secondary font-semibold">{formatMoney(avgTicket)}</span>
          </div>
          {methods.map((method) => (
            <div key={method.code} className="flex justify-between gap-2 text-secondary">
              <span className="truncate">Ventas {method.name}:</span>
              <span className="font-semibold">{formatMoney(method.sales)}</span>
            </div>
          ))}
          {refundsTotal > 0 && (
            <div className="flex justify-between text-amber-600">
              <span>(-) Devoluciones:</span>
              <span className="font-semibold">-{formatMoney(refundsTotal)}</span>
            </div>
          )}
          {exchangeReturned > 0 && (
            <div className="flex justify-between text-indigo-600">
              <span>(-) Devuelto en cambios:</span>
              <span className="font-semibold">-{formatMoney(exchangeReturned)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border-card/80 pt-2 flex justify-between items-center">
 <span className="text-xs font-bold text-emerald-600 ">
          Total Ventas Netas:
        </span>
        <span className="font-mono text-base font-black text-emerald-600">
          {withLeadingMinus(netSales, formatMoney)}
        </span>
      </div>
    </div>
  );
};
