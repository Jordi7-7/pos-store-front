import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TodaySalesCard } from './TodaySalesCard';

vi.mock('@/modules/auth/presentation/hooks/useSession', () => ({ formatMoney: (value: number) => `$${value.toFixed(2)}` }));

describe('ventas de hoy', () => {
  it('con devoluciones muestra el neto en importe y en unidades, y el bruto aparte', () => {
    render(<TodaySalesCard totalSales={35} itemsCount={3} netSales={25} netItemsCount={2} refunds={{ totalRefunded: 10, itemsCount: 1, count: 1 }} />);

    expect(screen.getByText('Venta Neta').parentElement?.textContent).toContain('$25.00');
    expect(screen.getByText('Bruto: $35.00')).toBeTruthy();
    expect(screen.getByText('Productos vendidos').parentElement?.textContent).toContain('2 unidades');
  });

  it('sin el dato neto (servidor anterior) muestra lo vendido', () => {
    render(<TodaySalesCard totalSales={35} itemsCount={3} />);

    expect(screen.getByText('Productos vendidos').parentElement?.textContent).toContain('3 unidades');
  });
});
