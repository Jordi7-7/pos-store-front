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

  it('los cambios se muestran aparte de las devoluciones, con lo cobrado y lo devuelto en ellos', () => {
    render(
      <TodaySalesCard totalSales={25} itemsCount={1} netSales={16} netItemsCount={0} refunds={{ totalRefunded: 5, itemsCount: 1, count: 1 }} exchanges={{ count: 3, itemsCount: 3, charged: 15, returned: 4 }} />,
    );

    expect(screen.getByText('1 dev. hoy')).toBeTruthy();
    expect(screen.getByText('3 cambios')).toBeTruthy();
    expect(screen.getByLabelText('Cambios de hoy').textContent).toBe('Cambios:+$15.00 cobrado-$4.00 devuelto3 prendas cambiadas');
    expect(screen.getByText('Devoluciones:').closest('div')?.parentElement?.textContent).toContain('-$5.00');
  });

  it('un cambio sin diferencia no cuenta como devolución ni separa el bruto del neto', () => {
    render(<TodaySalesCard totalSales={10} itemsCount={1} netSales={10} netItemsCount={1} refunds={{ totalRefunded: 0, itemsCount: 0, count: 0 }} exchanges={{ count: 1, itemsCount: 1, charged: 0, returned: 0 }} />);

    expect(screen.getByLabelText('Cambios de hoy').textContent).toBe('Cambios:Sin diferencia1 prenda cambiada');
    expect(screen.queryByText('Devoluciones:')).toBeNull();
    expect(screen.getByText('Total vendido')).toBeTruthy();
    expect(screen.queryByText(/Bruto/)).toBeNull();
  });

  it('sin el dato neto (servidor anterior) muestra lo vendido', () => {
    render(<TodaySalesCard totalSales={35} itemsCount={3} />);

    expect(screen.getByText('Productos vendidos').parentElement?.textContent).toContain('3 unidades');
  });
});
