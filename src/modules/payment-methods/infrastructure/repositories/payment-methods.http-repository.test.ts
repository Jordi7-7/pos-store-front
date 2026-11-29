import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/apiClient', () => ({ apiClient: api }));

const { PaymentMethodsHttpRepository } = await import('./payment-methods.http-repository');

beforeEach(() => Object.values(api).forEach((fn) => fn.mockReset()));

describe('repositorio de métodos de pago', () => {
  it('lista, crea, cambia y ordena', async () => {
    api.get.mockResolvedValue([]);
    const repository = new PaymentMethodsHttpRepository();

    await repository.list();
    await repository.create({ name: 'De Una', type: 'TRANSFER' as never, requiresReference: true });
    await repository.update('m1', { isActive: false });
    await repository.reorder(['m2', 'm1']);

    expect(api.get).toHaveBeenCalledWith('/payment-methods');
    expect(api.post).toHaveBeenCalledWith('/payment-methods', { name: 'De Una', type: 'TRANSFER', requiresReference: true });
    expect(api.put.mock.calls).toEqual([['/payment-methods/m1', { isActive: false }], ['/payment-methods/order', { ids: ['m2', 'm1'] }]]);
  });
});
