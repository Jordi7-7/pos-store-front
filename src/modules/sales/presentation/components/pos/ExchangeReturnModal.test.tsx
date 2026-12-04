import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { backpack } from '@/test/fixtures/backpack';
import { ExchangeReturnModal } from './ExchangeReturnModal';

const { toast, searchPos, refundSale, exchangeProducts, quoted, refreshQuote } = vi.hoisted(() => ({
  toast: { success: vi.fn(), info: vi.fn(), warning: vi.fn(), error: vi.fn() },
  searchPos: vi.fn(),
  refundSale: vi.fn(),
  exchangeProducts: vi.fn(),
  /** Lo que responderá la cotización del servidor: la diferencia y cuántas unidades respetan lo pagado. */
  quoted: { difference: 0, keptUnits: 0 },
  refreshQuote: vi.fn(),
}));
vi.mock('../../hooks/exchange/useExchangeQuote', () => ({
  useExchangeQuote: (content: { newItems: Array<{ variantId: string; quantity: number; price: number }> } | null) => ({
    quote: content
      ? {
          returnedTotal: 10,
          newTotal: 10 + quoted.difference,
          difference: quoted.difference,
          lines: content.newItems.map((item) => ({ ...item, discountAmount: 0, total: 10 + quoted.difference, keepsPaidPrice: quoted.keptUnits > 0 })),
        }
      : undefined,
    isQuoting: false,
    quoteError: null,
    refreshQuote,
  }),
}));
const sale = vi.hoisted(() => ({
  id: 's1',
  invoiceNumber: '001-001-000000001',
  total: 10,
  status: 'COMPLETED',
  items: [{ saleItemId: 'i1', variantId: 'old', productName: 'Camisa', sku: 'CAM-1', attributes: '', quantity: 1, refundedQty: 0, refundableQty: 1, price: 10, cost: 4, discountAmount: 0 }],
  payments: [{ paymentMethod: 'TARJETA', paymentMethodName: 'Tarjeta', paymentMethodType: 'CARD', amount: 10 }],
  exchanges: [],
}));
vi.mock('@/modules/payment-methods/presentation/hooks/usePaymentMethods', () => ({
  usePaymentMethods: () => ({
    methods: [
      { id: '1', code: 'EFECTIVO', name: 'Efectivo', type: 'CASH', requiresReference: false, isActive: true, sortOrder: 1 },
      { id: '2', code: 'TARJETA', name: 'Tarjeta', type: 'CARD', requiresReference: false, isActive: true, sortOrder: 2 },
      { id: '3', code: 'BANCO', name: 'Banco', type: 'TRANSFER', requiresReference: true, isActive: true, sortOrder: 3 },
    ],
  }),
  usePaymentMethodMutations: () => ({}),
}));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/modules/auth/presentation/hooks/useSession', () => ({ formatMoney: (value: number) => `$${value.toFixed(2)}` }));
vi.mock('@/modules/auth/presentation/hooks/useCurrencySymbol', () => ({ useCurrencySymbol: () => '$' }));
vi.mock('@/modules/products', () => ({ useVariantSearch: () => ({ searchPos }) }));
vi.mock('../../hooks/useSaleDetail', () => ({ useSaleByInvoice: () => ({ fetchSale: () => Promise.resolve(sale) }) }));
vi.mock('../../hooks/useSalesMutations', () => ({
  useExchangeProducts: () => ({ exchangeProducts, isExchanging: false }),
  useRefundSale: () => ({ refundSale, isRefunding: false }),
}));

const scanned = (sku: string) => ({
  id: sku,
  sku,
  barcode: '779',
  productName: 'Gorra',
  salePrice: 6,
  wholesalePrice: null,
  stock: 2,
  attributes: [{ name: 'Color', value: 'Rojo' }, { name: 'Talla', value: 'M' }],
});

/** Llega al paso de elegir entre devolver el dinero o cambiar, con una unidad seleccionada. */
async function openModes() {
  const onClose = vi.fn();
  const onExchanged = vi.fn();
  render(<ExchangeReturnModal isOpen onClose={onClose} onExchanged={onExchanged} activeSession={null} branchId="b1" cashSessionId="c1" />);
  await userEvent.type(screen.getByPlaceholderText(/Ej:/), '001-001-000000001{Enter}');
  await screen.findByText('Camisa');
  const addUnit = document.querySelector('.lucide-plus')?.closest('button');
  if (!addUnit) throw new Error('No está el botón para sumar una unidad a devolver');
  await userEvent.click(addUnit);
  await userEvent.click(screen.getByRole('button', { name: /Continuar/ }));
  return { onClose, onExchanged };
}

/** Llega al paso de escanear las prendas que se lleva el cliente. */
async function openExchange() {
  const { onClose, onExchanged } = await openModes();
  await userEvent.click(screen.getByRole('button', { name: /Cambio de Prenda/ }));
  const scan = (code: string) => userEvent.type(screen.getByPlaceholderText(/Escanear/), `${code}{Enter}`);
  return { onClose, onExchanged, scan };
}

describe('escanear en un cambio de mercancía', () => {
  beforeEach(() => vi.clearAllMocks());

  it('con el SKU base abre la elección y agrega solo la variante elegida', async () => {
    searchPos.mockResolvedValue({ kind: 'variable-product', product: backpack() });
    const { scan, onClose } = await openExchange();

    await scan('MNEG');
    const base = await screen.findByRole('group', { name: 'Base' });
    expect(screen.queryByText('SKU: MNEG-1')).toBeNull();
    await userEvent.click(within(base).getByRole('button', { name: 'Rojo' }));
    await userEvent.click(screen.getByRole('button', { name: /Agregar al cambio/ }));

    expect(await screen.findByText('SKU: MNEG-3')).toBeTruthy();
    expect(screen.getByText('Base: Rojo / Cierre: Negro / Copa: Rojo')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Base' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('cerrar la elección no cierra el cambio ni agrega nada', async () => {
    searchPos.mockResolvedValue({ kind: 'variable-product', product: backpack() });
    const { scan, onClose } = await openExchange();

    await scan('MNEG');
    await screen.findByRole('group', { name: 'Base' });
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('group', { name: 'Base' })).toBeNull();
    expect(screen.getByPlaceholderText(/Escanear/)).toBeTruthy();
    expect(screen.queryByText(/SKU: MNEG/)).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('con el SKU de una variante la agrega con su combinación', async () => {
    searchPos.mockResolvedValue({ kind: 'variants', variants: [scanned('GOR-ROJO')] });
    const { scan } = await openExchange();

    await scan('GOR-ROJO');

    expect(await screen.findByText('SKU: GOR-ROJO')).toBeTruthy();
    expect(screen.getByText('Color: Rojo / Talla: M')).toBeTruthy();
  });

  it('si el código es de varias variantes no elige por el cajero', async () => {
    searchPos.mockResolvedValue({ kind: 'variants', variants: [scanned('GOR-ROJO'), scanned('GOR-VERDE')] });
    const { scan } = await openExchange();

    await scan('779');

    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('varios productos')));
    expect(screen.queryByText(/SKU: GOR/)).toBeNull();
  });
});

describe('por dónde vuelve o se paga el dinero', () => {
  beforeEach(() => vi.clearAllMocks());

  const choose = (group: string, name: string) => userEvent.click(within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name }));

  it('en una devolución propone el método de la venta y permite cambiarlo', async () => {
    await openModes();
    await userEvent.click(screen.getByRole('button', { name: /Solo Devolución/ }));
    const group = screen.getByRole('radiogroup', { name: '¿Cómo devuelves el dinero?' });
    expect(within(group).getByRole('radio', { name: 'Tarjeta' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('No sale dinero de la caja.')).toBeTruthy();

    await choose('¿Cómo devuelves el dinero?', 'Efectivo');
    await userEvent.click(screen.getByRole('button', { name: /Confirmar Devolución/ }));

    expect(refundSale).toHaveBeenCalledWith(expect.objectContaining({ saleId: 's1', paymentMethod: 'EFECTIVO' }));
  });

  /** Llega a confirmar un cambio con una prenda escaneada y la cotización indicada. */
  async function openQuotedExchange(quote: { difference: number; keptUnits?: number }) {
    Object.assign(quoted, { keptUnits: 0, ...quote });
    searchPos.mockResolvedValue({ kind: 'variants', variants: [scanned('GOR-ROJO')] });
    const opened = await openExchange();
    await opened.scan('GOR-ROJO');
    await screen.findByText('SKU: GOR-ROJO');
    return opened;
  }

  it('tras escanear, el regreso del cursor al buscador no se lo quita a la referencia que el cajero ya está escribiendo', async () => {
    await openQuotedExchange({ difference: 5 });
    await choose('Método de la diferencia', 'Banco');
    const reference = screen.getByLabelText('Número de referencia');
    await userEvent.click(reference);
    // Deja pasar el regreso diferido del cursor al buscador (100 ms)
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(document.activeElement).toBe(reference);
  });

  it('si el cliente paga, envía la diferencia mostrada con su método y referencia, y entrega el comprobante', async () => {
    const receipt = { id: 'x', difference: 5 };
    exchangeProducts.mockResolvedValue(receipt);
    const { onClose, onExchanged } = await openQuotedExchange({ difference: 5 });
    expect(screen.getByLabelText('Diferencia del cambio').textContent).toBe('Cliente paga$5.00');

    await choose('Método de la diferencia', 'Banco');
    await userEvent.type(screen.getByLabelText('Número de referencia'), '4455');
    await userEvent.click(screen.getByRole('button', { name: /Confirmar Cambio/ }));

    expect(exchangeProducts).toHaveBeenCalledWith(
      expect.objectContaining({ originalSaleId: 's1', difference: 5, method: expect.objectContaining({ code: 'BANCO' }), referenceNumber: '4455' }),
    );
    expect(onExchanged).toHaveBeenCalledWith(receipt);
    expect(onClose).toHaveBeenCalled();
  });

  it('si se le devuelve dinero elige por dónde, sin pedir referencia', async () => {
    await openQuotedExchange({ difference: -4 });

    await choose('Método de la diferencia', 'Banco');

    expect(screen.getByLabelText('Diferencia del cambio').textContent).toBe('Devolver al cliente$4.00');
    expect(screen.queryByLabelText('Número de referencia')).toBeNull();
  });

  it('un cambio del mismo producto no pide método ni deja poner descuento', async () => {
    await openQuotedExchange({ difference: 0, keptUnits: 1 });

    expect(screen.getByText('Mismo producto: se respeta lo pagado')).toBeTruthy();
    expect(screen.getByLabelText('Diferencia del cambio').textContent).toBe('Sin diferencia$0.00');
    expect(screen.queryByRole('radiogroup', { name: 'Método de la diferencia' })).toBeNull();
    expect(screen.queryByTitle('Descuento (%)')).toBeNull();
  });

  it('si falla, la pantalla sigue abierta para reintentar y se vuelven a pedir los importes', async () => {
    exchangeProducts.mockRejectedValue(new Error('sin red'));
    const { onClose, onExchanged } = await openQuotedExchange({ difference: 0 });

    await userEvent.click(screen.getByRole('button', { name: /Confirmar Cambio/ }));

    await vi.waitFor(() => expect(refreshQuote).toHaveBeenCalled());
    expect(toast.error).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(onExchanged).not.toHaveBeenCalled();
    expect(screen.getByText('SKU: GOR-ROJO')).toBeTruthy();
  });
});
