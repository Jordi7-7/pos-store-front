import { describe, expect, it } from 'vitest';
import { SaleStatus } from '../enums/payments';
import { saleOutcomes, SaleOutcome } from './sale-outcome';

/** Una venta de tres camisas. */
const of = (exchanged: number, returned: number) =>
  saleOutcomes(exchanged + returned >= 3 ? SaleStatus.REFUNDED : exchanged + returned > 0 ? SaleStatus.PARTIALLY_REFUNDED : SaleStatus.COMPLETED, { sold: 3, exchanged, returned });

describe('qué se dice de una venta', () => {
  it.each([
    ['no volvió nada', 0, 0, [SaleOutcome.COMPLETED]],
    ['cambió las tres', 3, 0, [SaleOutcome.EXCHANGED]],
    ['cambió una y se quedó con dos', 1, 0, [SaleOutcome.PARTIALLY_EXCHANGED]],
    ['devolvió las tres', 0, 3, [SaleOutcome.RETURNED]],
    ['devolvió una y se quedó con dos', 0, 1, [SaleOutcome.PARTIALLY_RETURNED]],
    ['cambió una y devolvió otra', 1, 1, [SaleOutcome.PARTIALLY_EXCHANGED, SaleOutcome.PARTIALLY_RETURNED]],
    ['cambió dos y devolvió una', 2, 1, [SaleOutcome.PARTIALLY_EXCHANGED, SaleOutcome.PARTIALLY_RETURNED]],
  ])('si %s', (_case, exchanged, returned, expected) => {
    expect(of(exchanged, returned)).toEqual(expected);
  });

  it('sin el detalle de las prendas usa el estado, y una venta anulada sigue anulada', () => {
    expect(saleOutcomes(SaleStatus.REFUNDED)).toEqual([SaleOutcome.RETURNED]);
    expect(saleOutcomes(SaleStatus.PARTIALLY_REFUNDED)).toEqual([SaleOutcome.PARTIALLY_RETURNED]);
    expect(saleOutcomes(SaleStatus.CANCELLED, { sold: 1, exchanged: 0, returned: 0 })).toEqual([SaleOutcome.CANCELLED]);
  });
});
