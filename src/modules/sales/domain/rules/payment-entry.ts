import { PaymentMethodType } from '@/shared/domain/enums/payments';
import { Money } from '@/shared/domain/value-objects/money';

/** Un pago que el cajero ya añadió a la venta, con lo que recibió (puede superar el total si es efectivo). */
export interface AddedPayment {
  paymentMethod: string;
  name: string;
  type: PaymentMethodType;
  amount: number;
  referenceNumber?: string;
}

const sum = (payments: readonly AddedPayment[]): Money => Money.sum(payments.map((payment) => Money.of(payment.amount)));

/**
 * Los pagos sin efectivo superan el total (p. ej. se quitó un producto después de cobrar con tarjeta): no se puede
 * completar así, porque se registraría menos de lo que se cobró en la terminal.
 */
export function exceedsWithoutCash(total: number, payments: readonly AddedPayment[]): boolean {
  return sum(payments.filter((payment) => payment.type !== PaymentMethodType.CASH)).greaterThan(Money.of(total));
}

/** El cambio a entregar: solo sale del efectivo recibido. */
export function cashChange(total: number, payments: readonly AddedPayment[]): number {
  const excess = sum(payments).minus(Money.of(total));
  if (excess.isNegative()) return 0;
  const cash = sum(payments.filter((payment) => payment.type === PaymentMethodType.CASH));
  return (excess.lessThan(cash) ? excess : cash).toNumber();
}
