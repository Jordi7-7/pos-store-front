import type { RequestAttempt } from '../../domain/rules/request-attempt';
import type { ProcessRefundInput, SalesRepository } from '../ports/sales.repository';

export class RefundSaleError extends Error {
  readonly code = 'NOTHING_TO_REFUND';
  constructor() {
    super('Selecciona al menos un producto con cantidad para devolver.');
    this.name = 'RefundSaleError';
  }
}

export interface RefundSaleCommand {
  branchId: string;
  saleId: string;
  cashSessionId: string;
  /** Motivo escrito por el cajero; si está vacío se usa `defaultReason`. */
  reason: string;
  defaultReason: string;
  items: Array<{ variantId: string; saleItemId?: string; quantity: number }>;
  /** Con qué método se devuelve el dinero; sin él, efectivo. */
  paymentMethod?: string;
}

/**
 * Devolver productos de una venta. Ignora las líneas con cantidad 0 y exige al menos una. Reintentar tras un corte de
 * red no devuelve dos veces: va con la misma clave de intento.
 */
export class RefundSale {
  constructor(
    private readonly repository: Pick<SalesRepository, 'processRefund'>,
    private readonly attempts: RequestAttempt,
  ) {}

  async execute(command: RefundSaleCommand): Promise<void> {
    const items = command.items.filter((item) => item.quantity > 0);
    if (items.length === 0) throw new RefundSaleError();

    const request: ProcessRefundInput = {
      branchId: command.branchId,
      saleId: command.saleId,
      cashSessionId: command.cashSessionId,
      reason: command.reason.trim() || command.defaultReason,
      items,
      ...(command.paymentMethod ? { paymentMethod: command.paymentMethod } : {}),
    };
    const fingerprint = JSON.stringify(request);
    await this.repository.processRefund({ ...request, clientRequestId: this.attempts.idFor(fingerprint) });
    this.attempts.complete(fingerprint);
  }
}
