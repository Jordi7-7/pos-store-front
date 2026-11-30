import { describe, expect, it, vi } from 'vitest';
import { RequestAttempt } from '../../domain/rules/request-attempt';
import type { ExchangeReceiptEntity } from '../../domain/entities/exchange.entity';
import { ExchangeProducts, type ExchangeCommand } from './exchange-products';
import type { SalesRepository } from '../ports/sales.repository';
import { RefundSale, RefundSaleError } from './refund-sale';

/** Claves de intento predecibles: key-1, key-2… */
const attempts = () => {
  let n = 0;
  return new RequestAttempt(() => `key-${++n}`);
};

describe('RefundSale', () => {
  const setup = () => {
    const processRefund = vi.fn<SalesRepository['processRefund']>(async () => undefined);
    return { processRefund, useCase: new RefundSale({ processRefund }, attempts()) };
  };
  const base = { branchId: 'b', saleId: 's', cashSessionId: 'c', reason: '  ', defaultReason: 'Devolución desde POS', items: [{ variantId: 'v1', quantity: 2 }, { variantId: 'v2', quantity: 0 }] };

  it('envía solo las líneas con cantidad y usa el motivo por defecto si está vacío', async () => {
    const { processRefund, useCase } = setup();
    await useCase.execute(base);
    expect(processRefund).toHaveBeenCalledWith({ branchId: 'b', saleId: 's', cashSessionId: 'c', reason: 'Devolución desde POS', items: [{ variantId: 'v1', quantity: 2 }], clientRequestId: 'key-1' });
  });

  it('reintentar tras un fallo usa la misma clave (no devuelve dos veces); la siguiente devolución lleva otra', async () => {
    const { processRefund, useCase } = setup();
    processRefund.mockRejectedValueOnce(new Error('sin red'));

    await expect(useCase.execute(base)).rejects.toThrow('sin red');
    await useCase.execute(base);
    await useCase.execute(base);

    expect(processRefund.mock.calls.map(([request]) => request.clientRequestId)).toEqual(['key-1', 'key-1', 'key-2']);
  });

  it('conserva el motivo escrito (recortado)', async () => {
    const { processRefund, useCase } = setup();
    await useCase.execute({ ...base, reason: ' Talla ' });
    expect(processRefund.mock.calls[0]?.[0].reason).toBe('Talla');
  });

  it('envía el método por el que se devuelve el dinero', async () => {
    const { processRefund, useCase } = setup();
    await useCase.execute({ ...base, paymentMethod: 'TARJETA' });
    expect(processRefund.mock.calls[0]?.[0].paymentMethod).toBe('TARJETA');
  });

  it('sin cantidades no llama al servidor', async () => {
    const { processRefund, useCase } = setup();
    await expect(useCase.execute({ ...base, items: [{ variantId: 'v', quantity: 0 }] })).rejects.toBeInstanceOf(RefundSaleError);
    expect(processRefund).not.toHaveBeenCalled();
  });
});

describe('ExchangeProducts', () => {
  const command: ExchangeCommand = {
    branchId: 'b', cashSessionId: 'c', originalSaleId: 's', reason: '  ',
    returned: [{ variantId: 'v1', saleItemId: 'i1', quantity: 1 }, { variantId: 'v2', quantity: 0 }],
    newLines: [{ variantId: 'n1', quantity: 2, price: 20, discountAmount: 5 }],
    difference: 12,
    method: { code: 'EFECTIVO', name: 'Efectivo', requiresReference: false },
  };
  const bank = { code: 'BANCO', name: 'Banco', requiresReference: true };
  const receipt = { id: 'x' } as ExchangeReceiptEntity;
  const setup = () => {
    const createExchange = vi.fn<SalesRepository['createExchange']>(async () => receipt);
    return { createExchange, useCase: new ExchangeProducts({ createExchange }, attempts()) };
  };

  it('envía una sola operación con lo devuelto, lo nuevo (descuento de la línea) y la diferencia mostrada', async () => {
    const { createExchange, useCase } = setup();

    expect(await useCase.execute(command)).toBe(receipt);

    expect(createExchange).toHaveBeenCalledTimes(1);
    expect(createExchange.mock.calls[0]?.[0]).toEqual({
      branchId: 'b', cashSessionId: 'c', originalSaleId: 's', clientRequestId: 'key-1',
      returned: [{ variantId: 'v1', saleItemId: 'i1', quantity: 1 }],
      newItems: [{ variantId: 'n1', quantity: 2, price: 20, discountAmount: 10, discountType: undefined, discountRate: undefined }],
      expectedDifference: 12,
      paymentMethod: 'EFECTIVO',
    });
  });

  it('reintentar tras un corte de red repite la misma clave: el servidor no hace el cambio dos veces', async () => {
    const { createExchange, useCase } = setup();
    createExchange.mockRejectedValueOnce(new Error('sin red'));

    await expect(useCase.execute(command)).rejects.toThrow('sin red');
    await useCase.execute(command);
    await useCase.execute(command);

    expect(createExchange.mock.calls.map(([request]) => request.clientRequestId)).toEqual(['key-1', 'key-1', 'key-2']);
  });

  it('si el cliente paga con un método que la pide, envía la referencia y sin ella no llama al servidor', async () => {
    const { createExchange, useCase } = setup();

    await expect(useCase.execute({ ...command, method: bank, referenceNumber: '  ' })).rejects.toMatchObject({ code: 'REFERENCE_REQUIRED' });
    expect(createExchange).not.toHaveBeenCalled();

    await useCase.execute({ ...command, method: bank, referenceNumber: ' 55 ' });
    expect(createExchange.mock.calls[0]?.[0]).toMatchObject({ paymentMethod: 'BANCO', referenceNumber: '55' });
  });

  it('si se le devuelve dinero no hay referencia, aunque el método la pida', async () => {
    const { createExchange, useCase } = setup();

    await useCase.execute({ ...command, difference: -3, method: bank, referenceNumber: '55' });

    expect(createExchange.mock.calls[0]?.[0]).toMatchObject({ paymentMethod: 'BANCO', expectedDifference: -3 });
    expect(createExchange.mock.calls[0]?.[0].referenceNumber).toBeUndefined();
  });

  it('sin diferencia no manda método ni referencia', async () => {
    const { createExchange, useCase } = setup();

    await useCase.execute({ ...command, difference: 0, method: bank });

    expect(createExchange.mock.calls[0]?.[0].paymentMethod).toBeUndefined();
    expect(createExchange.mock.calls[0]?.[0].referenceNumber).toBeUndefined();
  });

  it('sin productos nuevos no llama al servidor', async () => {
    const { createExchange, useCase } = setup();
    await expect(useCase.execute({ ...command, newLines: [] })).rejects.toMatchObject({ code: 'EMPTY_EXCHANGE' });
    expect(createExchange).not.toHaveBeenCalled();
  });
});
