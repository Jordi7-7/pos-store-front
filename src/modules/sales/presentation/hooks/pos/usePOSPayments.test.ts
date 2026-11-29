import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentMethodType } from '@/shared/domain/enums/payments';
import type { PaymentMethodEntity } from '@/modules/payment-methods';

const warning = vi.hoisted(() => vi.fn());
vi.mock('sonner', () => ({ toast: { warning, error: vi.fn(), success: vi.fn(), info: vi.fn() } }));

const { usePOSPayments } = await import('./usePOSPayments');

const method = (code: string, type: PaymentMethodType, extra: Partial<PaymentMethodEntity> = {}): PaymentMethodEntity => ({
  id: code, code, name: code, type, requiresReference: false, isActive: true, sortOrder: 1, ...extra,
});
const METHODS = [
  method('EFECTIVO', PaymentMethodType.CASH),
  method('TARJETA', PaymentMethodType.CARD, { sortOrder: 2 }),
  method('BANCO', PaymentMethodType.TRANSFER, { sortOrder: 3, requiresReference: true }),
  method('VALE', PaymentMethodType.OTHER, { sortOrder: 4, isActive: false }),
];

beforeEach(() => warning.mockReset());

describe('cobro exacto (atajo F8)', () => {
  it('añade de una vez lo que falta con el método elegido y deja la venta pagada', () => {
    const { result } = renderHook(() => usePOSPayments(310.1, METHODS));
    act(() => result.current.setSelectedMethod('TARJETA'));
    act(() => result.current.handleAddExactPayment());
    expect(result.current.addedPayments).toEqual([{ paymentMethod: 'TARJETA', name: 'TARJETA', type: 'CARD', amount: 310.1 }]);
    expect(result.current.remaining).toBe(0);
  });

  it('con un pago parcial, cobra solo el resto (sin errores de coma flotante)', () => {
    const { result } = renderHook(() => usePOSPayments(0.3, METHODS));
    act(() => result.current.setCustomAmountText('0.1'));
    act(() => result.current.handleAddPayment());
    act(() => result.current.handleAddExactPayment());
    expect(result.current.addedPayments.map((p) => p.amount)).toEqual([0.1, 0.2]);
    expect(result.current.amountPaid).toBe(0.3);
  });

  it('si ya está pagada, avisa y no añade nada', () => {
    const { result } = renderHook(() => usePOSPayments(50, METHODS));
    act(() => result.current.handleAddExactPayment());
    act(() => result.current.handleAddExactPayment());
    expect(result.current.addedPayments).toHaveLength(1);
    expect(warning).toHaveBeenCalledWith('La venta ya está totalmente pagada.');
  });

  it('con el carrito vacío (nada que cobrar) no añade ningún pago', () => {
    const { result } = renderHook(() => usePOSPayments(0, METHODS));
    act(() => result.current.handleAddExactPayment());
    expect(result.current.addedPayments).toEqual([]);
  });
});

describe('métodos de la tienda al cobrar', () => {
  it('solo ofrece los activos y empieza en efectivo', () => {
    const { result } = renderHook(() => usePOSPayments(10, METHODS));

    expect(result.current.methods.map((m) => m.code)).toEqual(['EFECTIVO', 'TARJETA', 'BANCO']);
    expect(result.current.selectedMethod?.code).toBe('EFECTIVO');
  });

  it('un método que pide referencia no se añade sin ella; con ella la guarda recortada y limpia el campo', () => {
    const { result } = renderHook(() => usePOSPayments(10, METHODS));
    act(() => result.current.setSelectedMethod('BANCO'));
    act(() => result.current.handleAddExactPayment());

    expect(result.current.addedPayments).toEqual([]);
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('referencia'));

    act(() => result.current.setReferenceText('  7788 '));
    act(() => result.current.handleAddExactPayment());
    expect(result.current.addedPayments[0]).toMatchObject({ paymentMethod: 'BANCO', amount: 10, referenceNumber: '7788' });
    expect(result.current.referenceText).toBe('');
  });

  it('sin efectivo no se puede recibir más de lo que falta; con efectivo sí, y hay cambio', () => {
    const { result } = renderHook(() => usePOSPayments(10, METHODS));
    act(() => result.current.setSelectedMethod('TARJETA'));
    act(() => result.current.setCustomAmountText('20'));
    act(() => result.current.handleAddPayment());
    expect(result.current.addedPayments).toEqual([]);

    act(() => result.current.setSelectedMethod('EFECTIVO'));
    act(() => result.current.setCustomAmountText('20'));
    act(() => result.current.handleAddPayment());
    expect(result.current.change).toBe(10);
    expect(result.current.nonCashExcess).toBe(false);
  });

  it('si el total baja por debajo de lo cobrado con tarjeta, lo marca', () => {
    const { result, rerender } = renderHook(({ total }) => usePOSPayments(total, METHODS), { initialProps: { total: 30 } });
    act(() => result.current.setSelectedMethod('TARJETA'));
    act(() => result.current.handleAddExactPayment());

    rerender({ total: 20 });

    expect(result.current.nonCashExcess).toBe(true);
    expect(result.current.change).toBe(0);
  });
});
