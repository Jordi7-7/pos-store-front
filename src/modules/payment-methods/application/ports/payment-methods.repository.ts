import type { PaymentMethodType } from '@/shared/domain/enums/payments';
import type { PaymentMethodEntity } from '../../domain/entities/payment-method.entity';

export interface CreatePaymentMethodInput {
  name: string;
  type: PaymentMethodType;
  requiresReference: boolean;
}

export type UpdatePaymentMethodInput = Partial<Pick<PaymentMethodEntity, 'name' | 'requiresReference' | 'isActive'>>;

export interface PaymentMethodsRepository {
  list(): Promise<PaymentMethodEntity[]>;
  create(input: CreatePaymentMethodInput): Promise<void>;
  update(id: string, input: UpdatePaymentMethodInput): Promise<void>;
  reorder(ids: string[]): Promise<void>;
}
