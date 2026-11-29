import { describe, expect, it } from 'vitest';
import { toRecordedPaymentMethod } from './payments';

describe('método guardado en un pago', () => {
  it('usa el nombre y el tipo que manda el servidor', () => {
    expect(toRecordedPaymentMethod({ paymentMethod: 'DE_UNA', paymentMethodName: 'De Una', paymentMethodType: 'TRANSFER' })).toEqual({
      paymentMethod: 'DE_UNA',
      paymentMethodName: 'De Una',
      paymentMethodType: 'TRANSFER',
    });
  });

  it('con un servidor anterior los deduce del código, y sin código es efectivo', () => {
    expect(toRecordedPaymentMethod({ paymentMethod: 'TARJETA' })).toMatchObject({ paymentMethodName: 'Tarjeta', paymentMethodType: 'CARD' });
    expect(toRecordedPaymentMethod({})).toEqual({ paymentMethod: 'EFECTIVO', paymentMethodName: 'Efectivo', paymentMethodType: 'CASH' });
    expect(toRecordedPaymentMethod({ paymentMethod: 'RARO', paymentMethodType: 'X' })).toMatchObject({ paymentMethodName: 'RARO', paymentMethodType: 'OTHER' });
  });
});
