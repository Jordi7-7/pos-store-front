import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  valuedInventory: vi.fn(),
  write: vi.fn(),
  printHtml: vi.fn(),
  downloadBlob: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('../../infrastructure/dependencies', () => ({
  reportsRepository: { valuedInventory: mocks.valuedInventory },
  tableWorkbookWriter: { write: mocks.write },
}));
vi.mock('@/shared/presentation/export/print-html', () => ({ printHtml: mocks.printHtml }));
vi.mock('@/shared/presentation/export/download-blob', () => ({ downloadBlob: mocks.downloadBlob }));
vi.mock('sonner', () => ({ toast: { error: mocks.toastError, success: vi.fn(), warning: vi.fn() } }));
vi.mock('@/modules/auth/presentation/hooks/useSession', () => ({
  useTenant: () => ({ name: 'Mi tienda' }),
  formatMoney: (value: number) => `$${value}`,
}));
vi.mock('@/modules/auth/presentation/hooks/useFormatters', () => ({
  useFormatters: () => ({ money: (value: number) => `$${value}`, shortDate: () => '30/11/2026' }),
}));

const { ValuedInventoryTab } = await import('./ValuedInventoryTab');

const page = {
  data: [{ sku: 'A-1', name: 'Polo', quantity: 2, purchasePrice: 5, totalValue: 10 }],
  meta: { total: 30, page: 1, limit: 10, totalPages: 3, totalQuantity: 60, totalValue: 300 },
};
const isFullReport = (params?: { page?: number }) => params?.page === undefined;

async function openReport() {
  render(<ValuedInventoryTab selectedBranchId="norte" />);
  await screen.findByText('A-1');
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.valuedInventory.mockResolvedValue(page);
  mocks.write.mockResolvedValue(new Blob());
});

describe('existencias valuadas', () => {
  it('«Actualizar» vuelve a pedir la misma sucursal y página', async () => {
    const user = await openReport();
    mocks.valuedInventory.mockClear();

    await user.click(screen.getByRole('button', { name: 'Actualizar' }));

    expect(mocks.valuedInventory.mock.calls).toEqual([[{ page: 1, limit: 10, branchId: 'norte' }]]);
  });

  it.each(['Exportar a Excel', 'Exportar a PDF / Imprimir'])('si no llega el informe completo, «%s» avisa y no genera un archivo a medias', async (button) => {
    const user = await openReport();
    mocks.valuedInventory.mockImplementation((params) => (isFullReport(params) ? Promise.reject(new Error('sin red')) : Promise.resolve(page)));

    await user.click(screen.getByTitle(button));

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(mocks.write).not.toHaveBeenCalled();
    expect(mocks.downloadBlob).not.toHaveBeenCalled();
    expect(mocks.printHtml).not.toHaveBeenCalled();
  });

  it('con el informe completo exporta todas las filas de la sucursal, no solo la página', async () => {
    const user = await openReport();
    const all = [...page.data, { sku: 'A-2', name: 'Gorra', quantity: 1, purchasePrice: 3, totalValue: 3 }];
    mocks.valuedInventory.mockResolvedValue({ ...page, data: all });

    await user.click(screen.getByTitle('Exportar a Excel'));

    await waitFor(() => expect(mocks.downloadBlob).toHaveBeenCalled());
    expect(mocks.valuedInventory).toHaveBeenLastCalledWith({ branchId: 'norte' });
    expect(mocks.write.mock.calls[0]?.[0][0].rows.map((row: unknown[]) => row[0])).toEqual(['A-1', 'A-2']);
  });
});
