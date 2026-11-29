import { newItemsTotal } from '../../domain/rules/exchange-rules';
import type { Checkout, CheckoutLine } from './checkout';
import type { RefundSale } from './refund-sale';

export class ExchangeError extends Error {
  constructor(
    readonly code: 'EMPTY_EXCHANGE' | 'REFERENCE_REQUIRED' | 'REFUND_DONE_SALE_FAILED',
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'ExchangeError';
  }
}

export interface ExchangeCommand {
  branchId: string;
  cashSessionId: string;
  saleId: string;
  customerId?: string;
  returned: Array<{ variantId: string; saleItemId?: string; quantity: number }>;
  reason: string;
  newLines: readonly CheckoutLine[];
  /** El método de la diferencia. */
  method: { code: string; name: string; requiresReference: boolean };
  referenceNumber?: string;
}

/**
 * Cambio de producto: devuelve lo que trae el cliente y cobra lo nuevo, las dos cosas con el mismo método: así lo que
 * se mueve en ese método es justo la diferencia (positiva o negativa) y los demás no cambian. Son dos operaciones del
 * servidor; si falla la segunda la devolución ya está registrada, y se avisa con un error propio
 * para que el cajero no repita la devolución y cobre lo nuevo como una venta normal.
 */
export class ExchangeProducts {
  constructor(
    private readonly refund: Pick<RefundSale, 'execute'>,
    private readonly checkout: Pick<Checkout, 'execute'>,
  ) {}

  async execute(command: ExchangeCommand): Promise<{ newItemsTotal: number }> {
    if (command.newLines.length === 0) throw new ExchangeError('EMPTY_EXCHANGE', 'Agrega al menos un producto nuevo para el cambio.');
    const referenceNumber = command.referenceNumber?.trim();
    // Antes de devolver nada: sin la referencia el servidor rechazaría el cobro y la devolución ya estaría hecha
    if (command.method.requiresReference && !referenceNumber) {
      throw new ExchangeError('REFERENCE_REQUIRED', `Escribe el número de referencia del pago con ${command.method.name}.`);
    }

    await this.refund.execute({
      branchId: command.branchId,
      saleId: command.saleId,
      cashSessionId: command.cashSessionId,
      reason: command.reason,
      defaultReason: 'Cambio de prenda',
      items: command.returned,
      paymentMethod: command.method.code,
    });

    const total = newItemsTotal(command.newLines);
    try {
      await this.checkout.execute({
        branchId: command.branchId,
        cashSessionId: command.cashSessionId,
        customerId: command.customerId,
        lines: command.newLines,
        payments: [{ paymentMethod: command.method.code, amount: total, ...(referenceNumber ? { referenceNumber } : {}) }],
      });
    } catch (error) {
      throw new ExchangeError(
        'REFUND_DONE_SALE_FAILED',
        'La devolución ya quedó registrada, pero no se pudo cobrar el producto nuevo. No repitas la devolución: cobra el producto nuevo como una venta normal.',
        { cause: error },
      );
    }
    return { newItemsTotal: total };
  }
}
