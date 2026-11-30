import { Checkout } from '../application/use-cases/checkout';
import { ExchangeProducts } from '../application/use-cases/exchange-products';
import { RefundSale } from '../application/use-cases/refund-sale';
import { RequestAttempt } from '../domain/rules/request-attempt';
import { SalesHttpRepository } from './repositories/sales.http-repository';

/**
 * Raíz de composición del módulo: aquí se enchufan los adaptadores reales a los casos de uso.
 * Son únicos por pestaña para que un cobro, devolución o cambio pendiente conserve su clave de idempotencia.
 */
export const salesRepository = new SalesHttpRepository();
const newAttempt = () => new RequestAttempt(() => crypto.randomUUID());
export const checkout = new Checkout(salesRepository, newAttempt());
export const refundSale = new RefundSale(salesRepository, newAttempt());
export const exchangeProducts = new ExchangeProducts(salesRepository, newAttempt());
