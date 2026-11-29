import { apiClient } from '@/lib/apiClient';
import type { CreatePaymentMethodInput, PaymentMethodsRepository, UpdatePaymentMethodInput } from '../../application/ports/payment-methods.repository';
import type { PaymentMethodEntity } from '../../domain/entities/payment-method.entity';

/** Métodos de pago por HTTP. La API ya responde con la forma de la entidad. */
export class PaymentMethodsHttpRepository implements PaymentMethodsRepository {
  list(): Promise<PaymentMethodEntity[]> {
    return apiClient.get<PaymentMethodEntity[]>('/payment-methods');
  }

  async create(input: CreatePaymentMethodInput): Promise<void> {
    await apiClient.post('/payment-methods', input);
  }

  async update(id: string, input: UpdatePaymentMethodInput): Promise<void> {
    await apiClient.put(`/payment-methods/${id}`, input);
  }

  async reorder(ids: string[]): Promise<void> {
    await apiClient.put('/payment-methods/order', { ids });
  }
}
