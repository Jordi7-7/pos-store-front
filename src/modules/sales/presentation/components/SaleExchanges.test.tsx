import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createFormatters } from '@/shared/presentation/formatting/formatters';
import { toExchangeReceiptEntity } from '../../infrastructure/mappers/exchange.mapper';
import { SaleExchanges } from './SaleExchanges';

const mxn = createFormatters({ currencyCode: 'MXN', locale: 'es-MX', timezone: 'America/Mexico_City' });
vi.mock('@/modules/auth/presentation/hooks/useFormatters', () => ({ useFormatters: () => mxn }));
vi.mock('../../../printing/presentation/components/ExchangeTicketModal', () => ({
  ExchangeTicketModal: ({ exchange }: { exchange: { originalInvoiceNumber: string; newInvoiceNumber: string; taken: Array<{ lineDiscount: number }> } }) => (
    <div role="dialog">{`${exchange.originalInvoiceNumber} → ${exchange.newInvoiceNumber} · desc ${exchange.taken[0]?.lineDiscount}`}</div>
  ),
}));

const exchange = toExchangeReceiptEntity({
  id: 'e1',
  createdAt: '2026-11-29T22:30:00Z',
  branchName: 'Matriz',
  branchAddress: '',
  userName: 'Ana',
  customerName: 'Consumidor Final',
  refundId: 'r1',
  originalSale: { id: 's1', invoiceNumber: '001-001-000000001' },
  newSale: { id: 's7', invoiceNumber: '001-001-000000007' },
  returned: [{ sku: 'CAM-M', productName: 'Camisa', quantity: 1, amount: 9 }],
  returnedTotal: 9,
  taken: [{ sku: 'CHOM', productName: 'Chompa', quantity: 1, price: 25, discountAmount: 2, total: 23 }],
  newTotal: 23,
  difference: 14,
});

describe('cambios en el detalle de una venta', () => {
  it('en la venta original dice por cuál se cambió', () => {
    render(<SaleExchanges saleId="s1" exchanges={[exchange]} />);

    expect(screen.getByText('Se cambió por la venta 001-001-000000007')).toBeTruthy();
    expect(screen.getByText(/El cliente pagó \$14\.00/)).toBeTruthy();
  });

  it('en la venta nueva dice de dónde viene y permite reimprimir el comprobante', async () => {
    render(<SaleExchanges saleId="s7" exchanges={[exchange]} />);
    expect(screen.getByText('Esta venta viene de un cambio de la venta 001-001-000000001')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: /Comprobante de cambio/ }));

    expect(screen.getByRole('dialog').textContent).toBe('001-001-000000001 → 001-001-000000007 · desc 2');
  });
});
