import { SaleStatus } from '../enums/payments';

/** Qué pasó con las prendas de una venta, según el servidor. */
export interface SaleUnits {
  sold: number;
  /** Volvieron en un cambio de prenda. */
  exchanged: number;
  /** Se devolvieron sin cambio. */
  returned: number;
}

export enum SaleOutcome {
  COMPLETED = 'COMPLETED',
  EXCHANGED = 'EXCHANGED',
  PARTIALLY_EXCHANGED = 'PARTIALLY_EXCHANGED',
  RETURNED = 'RETURNED',
  PARTIALLY_RETURNED = 'PARTIALLY_RETURNED',
  CANCELLED = 'CANCELLED',
}

/** Sin el detalle de las prendas (un servidor anterior) solo se sabe lo que dice el estado. */
const FROM_STATUS: Record<SaleStatus, SaleOutcome> = {
  [SaleStatus.COMPLETED]: SaleOutcome.COMPLETED,
  [SaleStatus.PARTIALLY_REFUNDED]: SaleOutcome.PARTIALLY_RETURNED,
  [SaleStatus.REFUNDED]: SaleOutcome.RETURNED,
  [SaleStatus.CANCELLED]: SaleOutcome.CANCELLED,
};

/**
 * Cómo se describe una venta: cambiada, devuelta, las dos cosas o completada. Es «parcial» cuando esa operación no
 * abarcó todas sus prendas.
 */
export function saleOutcomes(status: SaleStatus, units?: SaleUnits): SaleOutcome[] {
  if (status === SaleStatus.CANCELLED || !units || (units.exchanged <= 0 && units.returned <= 0)) return [FROM_STATUS[status]];

  const outcomes: SaleOutcome[] = [];
  if (units.exchanged > 0) outcomes.push(units.exchanged >= units.sold ? SaleOutcome.EXCHANGED : SaleOutcome.PARTIALLY_EXCHANGED);
  if (units.returned > 0) outcomes.push(units.returned >= units.sold ? SaleOutcome.RETURNED : SaleOutcome.PARTIALLY_RETURNED);
  return outcomes;
}
