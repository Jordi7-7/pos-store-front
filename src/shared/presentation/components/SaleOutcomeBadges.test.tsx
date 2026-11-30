import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SaleStatus } from '@/shared/domain/enums/payments';
import { SaleOutcomeBadges } from './SaleOutcomeBadges';

const textOf = (element: React.ReactElement) => [...render(element).container.querySelectorAll('span > span')].map((badge) => badge.textContent);

describe('etiquetas de una venta', () => {
  it('una venta cambiada ya no dice «devuelta»', () => {
    expect(textOf(<SaleOutcomeBadges status={SaleStatus.REFUNDED} units={{ sold: 1, exchanged: 1, returned: 0 }} />)).toEqual(['Cambiada']);
  });

  it('cambiada en parte y devuelta en parte lleva las dos etiquetas', () => {
    expect(textOf(<SaleOutcomeBadges status={SaleStatus.PARTIALLY_REFUNDED} units={{ sold: 3, exchanged: 1, returned: 1 }} />)).toEqual(['Cambio parcial', 'Devolución parcial']);
  });

  it('la venta nueva de un cambio sigue completada y dice de dónde viene', () => {
    expect(textOf(<SaleOutcomeBadges status={SaleStatus.COMPLETED} units={{ sold: 1, exchanged: 0, returned: 0 }} fromExchange />)).toEqual(['Completada', 'Viene de un cambio']);
  });

  it('en una lista compacta no repite «Completada»', () => {
    expect(textOf(<SaleOutcomeBadges status={SaleStatus.COMPLETED} hideCompleted />)).toEqual([]);
  });
});
