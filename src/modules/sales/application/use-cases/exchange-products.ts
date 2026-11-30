import type { ExchangeReceiptEntity } from '../../domain/entities/exchange.entity';
import type { RequestAttempt } from '../../domain/rules/request-attempt';
import type { CreateExchangeInput, SalesRepository } from '../ports/sales.repository';
import { toSaleItem, type CheckoutLine } from './checkout';

export class ExchangeError extends Error {
  constructor(
    readonly code: 'EMPTY_EXCHANGE' | 'REFERENCE_REQUIRED',
    message: string,
  ) {
    super(message);
    this.name = 'ExchangeError';
  }
}

export interface ExchangeCommand {
  branchId: string;
  cashSessionId: string;
  originalSaleId: string;
  returned: Array<{ variantId: string; saleItemId?: string; quantity: number }>;
  newLines: readonly CheckoutLine[];
  reason: string;
  /** La diferencia que se le mostró al cliente (positiva si paga). */
  difference: number;
  /** El método de la diferencia; solo cuenta si hay diferencia. */
  method?: { code: string; name: string; requiresReference: boolean };
  referenceNumber?: string;
}

/**
 * Cambio de prenda: una sola operación del servidor, que se guarda entera o no se guarda. Si se corta la red,
 * reintentar es seguro: con la misma clave de intento el servidor responde con el cambio ya hecho.
 */
export class ExchangeProducts {
  constructor(
    private readonly repository: Pick<SalesRepository, 'createExchange'>,
    private readonly attempts: RequestAttempt,
  ) {}

  async execute(command: ExchangeCommand): Promise<ExchangeReceiptEntity> {
    if (command.newLines.length === 0) throw new ExchangeError('EMPTY_EXCHANGE', 'Agrega al menos un producto nuevo para el cambio.');

    const customerPays = command.difference > 0;
    const referenceNumber = customerPays ? command.referenceNumber?.trim() : undefined;
    if (customerPays && command.method?.requiresReference && !referenceNumber) {
      throw new ExchangeError('REFERENCE_REQUIRED', `Escribe el número de referencia del pago con ${command.method.name}.`);
    }

    const reason = command.reason.trim();
    const exchange: Omit<CreateExchangeInput, 'clientRequestId'> = {
      branchId: command.branchId,
      cashSessionId: command.cashSessionId,
      originalSaleId: command.originalSaleId,
      returned: command.returned.filter((item) => item.quantity > 0),
      newItems: command.newLines.map(toSaleItem),
      expectedDifference: command.difference,
      ...(reason ? { reason } : {}),
      ...(command.difference !== 0 && command.method ? { paymentMethod: command.method.code } : {}),
      ...(referenceNumber ? { referenceNumber } : {}),
    };

    const fingerprint = JSON.stringify(exchange);
    const receipt = await this.repository.createExchange({ ...exchange, clientRequestId: this.attempts.idFor(fingerprint) });
    this.attempts.complete(fingerprint);
    return receipt;
  }
}
