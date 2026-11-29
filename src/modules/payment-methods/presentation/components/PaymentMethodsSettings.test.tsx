import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentMethodsSettings } from './PaymentMethodsSettings';

const { create, update, reorder, permissions } = vi.hoisted(() => ({
  create: vi.fn(async () => undefined),
  update: vi.fn(async () => undefined),
  reorder: vi.fn(async () => undefined),
  permissions: { edit: true },
}));
vi.mock('@/modules/auth/presentation/stores/useAuthStore', () => ({ useAuthStore: (select: (state: unknown) => unknown) => select({ can: () => permissions.edit }) }));
vi.mock('../hooks/usePaymentMethods', () => ({
  usePaymentMethods: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    methods: [
      { id: '1', code: 'EFECTIVO', name: 'Efectivo', type: 'CASH', requiresReference: false, isActive: true, sortOrder: 1 },
      { id: '2', code: 'TARJETA', name: 'Tarjeta', type: 'CARD', requiresReference: false, isActive: true, sortOrder: 2 },
      { id: '3', code: 'BANCO', name: 'Banco', type: 'TRANSFER', requiresReference: true, isActive: false, sortOrder: 3 },
    ],
  }),
  usePaymentMethodMutations: () => ({ create, update, reorder, isSaving: false }),
}));

const row = (name: string) => within(screen.getByRole('listitem', { name }));

describe('configuración de métodos de pago', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions.edit = true;
  });

  it('el efectivo no se puede desactivar ni pedir referencia', () => {
    render(<PaymentMethodsSettings />);

    expect(row('Efectivo').getByRole('checkbox', { name: 'Activo' })).toBeDisabled();
    expect(row('Efectivo').getByRole('checkbox', { name: 'Pide referencia' })).toBeDisabled();
  });

  it('activa un método, pide referencia y cambia el orden', async () => {
    render(<PaymentMethodsSettings />);

    await userEvent.click(row('Banco').getByRole('checkbox', { name: 'Activo' }));
    await userEvent.click(row('Tarjeta').getByRole('checkbox', { name: 'Pide referencia' }));
    await userEvent.click(screen.getByRole('button', { name: 'Subir Banco' }));

    expect(update.mock.calls).toEqual([[{ id: '3', input: { isActive: true } }], [{ id: '2', input: { requiresReference: true } }]]);
    expect(reorder).toHaveBeenCalledWith(['1', '3', '2']);
  });

  it('crea un método nuevo con su tipo', async () => {
    render(<PaymentMethodsSettings />);

    await userEvent.click(screen.getByRole('button', { name: /Nuevo método/ }));
    await userEvent.type(screen.getByLabelText('Nombre'), '  De Una ');
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'OTHER');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Pedir número de referencia al cobrar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(create).toHaveBeenCalledWith({ name: 'De Una', type: 'OTHER', requiresReference: true });
  });

  it('cambiar el nombre envía solo el nombre', async () => {
    render(<PaymentMethodsSettings />);

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar nombre de Banco' }));
    const name = screen.getByLabelText('Nombre');
    await userEvent.clear(name);
    await userEvent.type(name, 'Banco Pichincha');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(update).toHaveBeenCalledWith({ id: '3', input: { name: 'Banco Pichincha' } });
  });

  it('sin permiso de editar solo se consulta', () => {
    permissions.edit = false;
    render(<PaymentMethodsSettings />);

    expect(screen.queryByRole('button', { name: /Nuevo método/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Subir/ })).toBeNull();
    for (const checkbox of screen.getAllByRole('checkbox')) expect(checkbox).toBeDisabled();
  });
});
