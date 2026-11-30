import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import { toSaleDetailEntity } from '../../../../infrastructure/mappers/sale.mapper';
import { ExchangeSelectItemsStep } from './ExchangeSelectItemsStep';

const mxn = createFormatters({ currencyCode: 'MXN', locale: 'es-MX', timezone: 'America/Mexico_City' });
vi.mock('@/modules/auth/presentation/hooks/useFormatters', () => ({ useFormatters: () => mxn }));
vi.mock('@/modules/auth/presentation/hooks/useSession', () => ({ formatMoney: (value: number) => `$${value.toFixed(2)}` }));
vi.mock('../../../../../printing/presentation/components/ExchangeTicketModal', () => ({
  ExchangeTicketModal: ({ exchange, onClose }: { exchange: { newInvoiceNumber: string }; onClose: () => void }) => (
    <div role="dialog">
      Comprobante {exchange.newInvoiceNumber}
      <button type="button" onClick={onClose}>
        Cerrar
      </button>
    </div>
  ),
}));

const exchange = {
  id: 'e1',
  createdAt: '2026-11-29T22:30:00Z',
  branchName: 'Matriz',
  branchAddress: '',
  userName: 'Ana',
  customerName: 'Consumidor Final',
  refundId: 'r1',
  originalSale: { id: 's1', invoiceNumber: '001-001-000000001' },
  newSale: { id: 's7', invoiceNumber: '001-001-000000007' },
  returned: [{ variantId: 'v1', sku: 'CAM-M', productName: 'Camisa', quantity: 1, amount: 10 }],
  returnedTotal: 10,
  taken: [{ sku: 'CAM-L', productName: 'Camisa', quantity: 1, price: 10, discountAmount: 0, total: 10 }],
  newTotal: 10,
  difference: 0,
};

const soldOne = (exchanges: Array<typeof exchange>) =>
  toSaleDetailEntity({
    id: 's1',
    invoiceNumber: '001-001-000000001',
    createdAt: '2026-11-29T20:00:00Z',
    status: 'REFUNDED',
    total: 10,
    subtotal: 10,
    items: [],
    payments: [],
    refunds: [],
    exchanges,
  } as unknown as Parameters<typeof toSaleDetailEntity>[0]);

const renderStep = (exchanges: Array<typeof exchange>) =>
  render(
    <ExchangeSelectItemsStep
      foundSale={soldOne(exchanges)}
      returnQtyMap={{}}
      onAdjustReturnQty={vi.fn()}
      selectedReturnItems={[]}
      totalToReturn={0}
      allItemsFullyRefunded
      onContinue={vi.fn()}
    />,
  );

describe('pantalla de cambios, venta ya cambiada', () => {
  it('dice por cuál se cambió y permite reimprimir el comprobante, aunque no queden prendas', async () => {
    renderStep([exchange]);
    expect(screen.getByText('Se cambió por la venta 001-001-000000007')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: /Comprobante de cambio/ }));
    expect(screen.getByRole('dialog').textContent).toContain('Comprobante 001-001-000000007');

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('una venta sin cambios no muestra esa sección', () => {
    renderStep([]);

    expect(screen.queryByRole('region', { name: 'Cambios' })).toBeNull();
  });
});
