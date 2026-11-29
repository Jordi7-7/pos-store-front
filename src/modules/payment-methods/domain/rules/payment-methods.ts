import { PaymentMethod, PaymentMethodType } from '@/shared/domain/enums/payments';
import type { PaymentMethodEntity } from '../entities/payment-method.entity';

/**
 * Con los que se puede cobrar si la lista de la tienda aún no llega (o el servidor no la ofrece todavía): vender nunca
 * debe quedar bloqueado por esto.
 */
export const DEFAULT_PAYMENT_METHODS: readonly PaymentMethodEntity[] = [
  { id: PaymentMethod.EFECTIVO, code: PaymentMethod.EFECTIVO, name: 'Efectivo', type: PaymentMethodType.CASH, requiresReference: false, isActive: true, sortOrder: 1 },
  { id: PaymentMethod.TARJETA, code: PaymentMethod.TARJETA, name: 'Tarjeta', type: PaymentMethodType.CARD, requiresReference: false, isActive: true, sortOrder: 2 },
];

export const CREATABLE_PAYMENT_METHOD_TYPES = [PaymentMethodType.CARD, PaymentMethodType.TRANSFER, PaymentMethodType.OTHER] as const;

export const MAX_PAYMENT_METHOD_NAME = 40;

export const isCash = (method: Pick<PaymentMethodEntity, 'type'>): boolean => method.type === PaymentMethodType.CASH;

export const sortedMethods = (methods: readonly PaymentMethodEntity[]): PaymentMethodEntity[] =>
  [...methods].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));

/** Los que se ofrecen para cobrar, en su orden. */
export const activeMethods = (methods: readonly PaymentMethodEntity[]): PaymentMethodEntity[] => sortedMethods(methods).filter((method) => method.isActive);

/** El elegido si sigue disponible; si no, el efectivo (o el primero). */
export function pickMethod(options: readonly PaymentMethodEntity[], code: string | undefined): PaymentMethodEntity | undefined {
  return options.find((method) => method.code === code) ?? options.find(isCash) ?? options[0];
}

/** Lo que falta para poder cobrar con este método, o `null` si está completo. */
export function referenceProblem(method: PaymentMethodEntity, reference: string): string | null {
  return method.requiresReference && !reference.trim() ? `Escribe el número de referencia del pago con ${method.name}.` : null;
}

/** Con qué se puede devolver el dinero de una venta: los activos y, además, aquellos con los que se cobró. */
export function refundOptions(methods: readonly PaymentMethodEntity[], salePayments: ReadonlyArray<{ paymentMethod: string }>): PaymentMethodEntity[] {
  const used = new Set(salePayments.map((payment) => payment.paymentMethod));
  return sortedMethods(methods).filter((method) => method.isActive || used.has(method.code));
}

/** Se propone el método de la venta si fue uno solo; si fue mixta (o no se sabe), efectivo. */
export function suggestedRefundCode(salePayments: ReadonlyArray<{ paymentMethod: string }>): string {
  const used = new Set(salePayments.map((payment) => payment.paymentMethod));
  const [only] = used;
  return used.size === 1 && only ? only : PaymentMethod.EFECTIVO;
}

/** La lista con el método movido un puesto; igual si ya está en el extremo. */
export function movedMethod(ids: readonly string[], id: string, step: -1 | 1): string[] {
  const next = [...ids];
  const from = next.indexOf(id);
  const to = from + step;
  const other = next[to];
  if (from < 0 || other === undefined) return next;
  next[to] = id;
  next[from] = other;
  return next;
}
