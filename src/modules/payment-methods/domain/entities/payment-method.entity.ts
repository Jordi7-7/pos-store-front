import type { PaymentMethodType } from '@/shared/domain/enums/payments';

/** Un método de pago de la tienda. */
export interface PaymentMethodEntity {
  id: string;
  /** Identificador estable que se envía al cobrar y devolver. */
  code: string;
  name: string;
  type: PaymentMethodType;
  /** Obliga a anotar el número de comprobante al cobrar. */
  requiresReference: boolean;
  isActive: boolean;
  sortOrder: number;
}
