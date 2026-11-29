/**
 * Vocabulario común de ventas y pagos. Lo usan varios módulos (ventas, turnos de caja, impresión,
 * reportes), por eso vive en el núcleo compartido y no dentro de uno de ellos.
 */

export enum SaleStatus {
  COMPLETED = 'COMPLETED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
  CANCELLED = 'CANCELLED',
}

/** Códigos de los dos métodos con los que empieza toda tienda; cada tienda puede tener más. */
export enum PaymentMethod {
  EFECTIVO = 'EFECTIVO',
  TARJETA = 'TARJETA',
}

/** Qué es un método de pago. Solo `CASH` entra a la caja (cuenta en el arqueo) y permite dar cambio. */
export enum PaymentMethodType {
  CASH = 'CASH',
  CARD = 'CARD',
  TRANSFER = 'TRANSFER',
  OTHER = 'OTHER',
}

export const PAYMENT_METHOD_TYPE_LABEL: Record<PaymentMethodType, string> = {
  [PaymentMethodType.CASH]: 'Efectivo',
  [PaymentMethodType.CARD]: 'Tarjeta',
  [PaymentMethodType.TRANSFER]: 'Transferencia',
  [PaymentMethodType.OTHER]: 'Otro',
};

/** Nombre y tipo de un método tal como quedaron guardados en un pago o una devolución. */
export interface RecordedPaymentMethod {
  paymentMethod: string;
  paymentMethodName: string;
  paymentMethodType: PaymentMethodType;
}

/**
 * Completa lo que el servidor manda de un pago. Un servidor anterior solo envía el código: se deduce el nombre y el
 * tipo de los dos métodos de siempre. Sin código, fue efectivo.
 */
export function toRecordedPaymentMethod(raw: { paymentMethod?: string | null; paymentMethodName?: string | null; paymentMethodType?: string | null }): RecordedPaymentMethod {
  const paymentMethod = raw.paymentMethod || PaymentMethod.EFECTIVO;
  const isCash = paymentMethod === PaymentMethod.EFECTIVO;
  const isCard = paymentMethod === PaymentMethod.TARJETA;
  const knownType = Object.values(PaymentMethodType).find((type) => type === raw.paymentMethodType);
  return {
    paymentMethod,
    paymentMethodName: raw.paymentMethodName || (isCash ? 'Efectivo' : isCard ? 'Tarjeta' : paymentMethod),
    paymentMethodType: knownType ?? (isCash ? PaymentMethodType.CASH : isCard ? PaymentMethodType.CARD : PaymentMethodType.OTHER),
  };
}
