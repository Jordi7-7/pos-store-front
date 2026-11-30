import React from 'react';
import { SaleStatus } from '@/shared/domain/enums/payments';
import { saleOutcomes, SaleOutcome, type SaleUnits } from '@/shared/domain/rules/sale-outcome';

const BADGE: Record<SaleOutcome, { label: string; className: string }> = {
  [SaleOutcome.COMPLETED]: { label: 'Completada', className: 'border-emerald-200 bg-emerald-100 text-emerald-800' },
  [SaleOutcome.EXCHANGED]: { label: 'Cambiada', className: 'border-indigo-200 bg-indigo-100 text-indigo-800' },
  [SaleOutcome.PARTIALLY_EXCHANGED]: { label: 'Cambio parcial', className: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  [SaleOutcome.RETURNED]: { label: 'Devuelta', className: 'border-rose-200 bg-rose-100 text-rose-800' },
  [SaleOutcome.PARTIALLY_RETURNED]: { label: 'Devolución parcial', className: 'border-amber-200 bg-amber-100 text-amber-800' },
  [SaleOutcome.CANCELLED]: { label: 'Cancelada', className: 'border-zinc-200 bg-zinc-100 text-zinc-800' },
};

const PILL = 'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold';

interface SaleOutcomeBadgesProps {
  status: SaleStatus;
  units?: SaleUnits;
  /** La venta es lo que el cliente se llevó en un cambio. */
  fromExchange?: boolean;
  /** En listas compactas, donde solo interesa lo que se salió de lo normal. */
  hideCompleted?: boolean;
}

/** Las etiquetas de una venta, iguales en todas las pantallas. */
export const SaleOutcomeBadges: React.FC<SaleOutcomeBadgesProps> = ({ status, units, fromExchange, hideCompleted }) => (
  <span className="inline-flex flex-wrap items-center justify-center gap-1">
    {saleOutcomes(status, units)
      .filter((outcome) => !(hideCompleted && outcome === SaleOutcome.COMPLETED))
      .map((outcome) => (
        <span key={outcome} className={`${PILL} ${BADGE[outcome].className}`}>
          {BADGE[outcome].label}
        </span>
      ))}
    {fromExchange && <span className={`${PILL} border-indigo-300 text-indigo-700`}>Viene de un cambio</span>}
  </span>
);
