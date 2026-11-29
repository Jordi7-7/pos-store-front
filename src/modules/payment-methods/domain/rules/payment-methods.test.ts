import { describe, expect, it } from 'vitest';
import { PaymentMethodType } from '@/shared/domain/enums/payments';
import type { PaymentMethodEntity } from '../entities/payment-method.entity';
import { activeMethods, movedMethod, pickMethod, referenceProblem, refundOptions, suggestedRefundCode } from './payment-methods';

const method = (code: string, type: PaymentMethodType, sortOrder: number, extra: Partial<PaymentMethodEntity> = {}): PaymentMethodEntity => ({
  id: code, code, name: code, type, requiresReference: false, isActive: true, sortOrder, ...extra,
});
const methods = [
  method('BANCO', PaymentMethodType.TRANSFER, 3, { requiresReference: true }),
  method('EFECTIVO', PaymentMethodType.CASH, 1),
  method('VALE', PaymentMethodType.OTHER, 4, { isActive: false }),
  method('TARJETA', PaymentMethodType.CARD, 2),
];
const codes = (list: PaymentMethodEntity[]) => list.map((m) => m.code);

describe('métodos de pago', () => {
  it('para cobrar salen los activos en su orden', () => {
    expect(codes(activeMethods(methods))).toEqual(['EFECTIVO', 'TARJETA', 'BANCO']);
  });

  it('si el elegido ya no está, se usa el efectivo', () => {
    expect(pickMethod(activeMethods(methods), 'BANCO')?.code).toBe('BANCO');
    expect(pickMethod(activeMethods(methods), 'VALE')?.code).toBe('EFECTIVO');
    expect(pickMethod([], 'VALE')).toBeUndefined();
  });

  it('pide la referencia solo si el método la exige', () => {
    const bank = method('BANCO', PaymentMethodType.TRANSFER, 1, { requiresReference: true });
    expect(referenceProblem(bank, '  ')).toMatch(/referencia/);
    expect(referenceProblem(bank, '123')).toBeNull();
    expect(referenceProblem(method('EFECTIVO', PaymentMethodType.CASH, 1), '')).toBeNull();
  });

  it('para devolver se ofrecen los activos y los usados en la venta, aunque estén desactivados', () => {
    expect(codes(refundOptions(methods, [{ paymentMethod: 'EFECTIVO' }]))).not.toContain('VALE');
    expect(codes(refundOptions(methods, [{ paymentMethod: 'VALE' }]))).toEqual(['EFECTIVO', 'TARJETA', 'BANCO', 'VALE']);
  });

  it('propone el método de la venta, y efectivo si fue mixta', () => {
    expect(suggestedRefundCode([{ paymentMethod: 'TARJETA' }, { paymentMethod: 'TARJETA' }])).toBe('TARJETA');
    expect(suggestedRefundCode([{ paymentMethod: 'TARJETA' }, { paymentMethod: 'EFECTIVO' }])).toBe('EFECTIVO');
    expect(suggestedRefundCode([])).toBe('EFECTIVO');
  });

  it('mueve un método un puesto sin salirse de la lista', () => {
    expect(movedMethod(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(movedMethod(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
  });
});
