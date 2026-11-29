import { describe, expect, it } from 'vitest';
import { PaymentMethodType } from '@/shared/domain/enums/payments';
import { cashChange, exceedsWithoutCash, type AddedPayment } from './payment-entry';

const pay = (type: PaymentMethodType, amount: number): AddedPayment => ({ paymentMethod: type, name: type, type, amount });
const cash = (amount: number) => pay(PaymentMethodType.CASH, amount);
const card = (amount: number) => pay(PaymentMethodType.CARD, amount);

describe('pagos de una venta', () => {
  it('el cambio sale solo del efectivo', () => {
    expect(cashChange(10, [cash(20)])).toBe(10);
    expect(cashChange(10, [card(6), cash(10)])).toBe(6);
    expect(cashChange(10, [card(5)])).toBe(0);
    expect(cashChange(10, [card(15), cash(2)])).toBe(2);
    expect(cashChange(0.3, [cash(0.1), cash(0.2)])).toBe(0);
  });

  it('detecta lo cobrado sin efectivo por encima del total', () => {
    expect(exceedsWithoutCash(10, [card(10)])).toBe(false);
    expect(exceedsWithoutCash(10, [card(8), pay(PaymentMethodType.TRANSFER, 3)])).toBe(true);
    expect(exceedsWithoutCash(10, [cash(50)])).toBe(false);
  });
});
