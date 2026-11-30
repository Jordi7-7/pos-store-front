import { useState, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { useSaleByInvoice } from './useSaleDetail';
import { useExchangeProducts, useRefundSale } from './useSalesMutations';
import { useExchangeNewItems } from './exchange/useExchangeNewItems';
import { useExchangeQuote } from './exchange/useExchangeQuote';
import { getErrorMessage } from '@/shared/presentation/formatting/error-messages';
import { toSaleItem } from '../../application/use-cases/checkout';
import { ExchangeError } from '../../application/use-cases/exchange-products';
import { RefundSaleError } from '../../application/use-cases/refund-sale';
import type { ExchangeReceiptEntity } from '../../domain/entities/exchange.entity';
import type { SaleDetailEntity } from '../../domain/entities/sale.entity';
import type { ModalStep, SaleItemRow } from '../components/pos/exchange-return/exchange-return.types';
import { formatMoney } from '../components/pos/exchange-return/exchange-return.types';
import { activeMethods, pickMethod, refundOptions, suggestedRefundCode, usePaymentMethods } from '@/modules/payment-methods';
import { returnTotal } from '../../domain/rules/exchange-rules';

interface UseExchangeReturnProps {
  branchId: string;
  cashSessionId: string;
  onClose: () => void;
  /** Con el cambio ya registrado, para imprimir su comprobante. */
  onExchanged?: (receipt: ExchangeReceiptEntity) => void;
}

export function useExchangeReturn({
  branchId,
  cashSessionId,
  onClose,
  onExchanged,
}: UseExchangeReturnProps) {
  const { fetchSale } = useSaleByInvoice();
  const { refundSale, isRefunding } = useRefundSale();
  const { exchangeProducts, isExchanging } = useExchangeProducts();

  // Modal flow state
  const [step, setStep] = useState<ModalStep>('search');
  const [invoiceInput, setInvoiceInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [foundSale, setFoundSale] = useState<SaleDetailEntity | null>(null);

  // Map saleItemId -> qty (una misma variante puede estar en varias líneas con precios distintos) to return
  const [returnQtyMap, setReturnQtyMap] = useState<Record<string, number>>({});

  // Reason
  const [reason, setReason] = useState('');

  // Método con el que se devuelve el dinero (devolución) o se paga la diferencia (cambio)
  const { methods } = usePaymentMethods();
  const [chosenRefundCode, setRefundCode] = useState<string>();
  const [chosenExchangeCode, setExchangeCode] = useState<string>();
  const [referenceText, setReferenceText] = useState('');

  const items = useExchangeNewItems(branchId);
  const { newItems, reset: resetNewItems } = items;

  const reset = useCallback(() => {
    setStep('search');
    setInvoiceInput('');
    setFoundSale(null);
    setReturnQtyMap({});
    setReason('');
    resetNewItems();
    setRefundCode(undefined);
    setExchangeCode(undefined);
    setReferenceText('');
  }, [resetNewItems]);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  // Search by invoice
  const handleSearch = useCallback(async () => {
    const inv = invoiceInput.trim();
    if (!inv) return;
    setIsSearching(true);
    try {
      const sale = await fetchSale(inv);
      setFoundSale(sale);
      const qtyMap: Record<string, number> = {};
      for (const item of sale.items) {
        qtyMap[item.saleItemId] = 0;
      }
      setReturnQtyMap(qtyMap);
      setStep('select-items');
    } catch (err) {
      toast.error(getErrorMessage(err, `No se encontró la venta con folio "${inv}"`));
    } finally {
      setIsSearching(false);
    }
  }, [invoiceInput, fetchSale]);

  // Adjust return qty
  const adjustReturnQty = useCallback((saleItemId: string, delta: number, max: number) => {
    setReturnQtyMap((prev) => ({
      ...prev,
      [saleItemId]: Math.min(max, Math.max(0, (prev[saleItemId] ?? 0) + delta)),
    }));
  }, []);

  const selectedReturnItems: SaleItemRow[] = useMemo(
    () => foundSale?.items?.filter((item: SaleItemRow) => (returnQtyMap[item.saleItemId] ?? 0) > 0) ?? [],
    [foundSale, returnQtyMap],
  );

  const allItemsFullyRefunded = !!foundSale && foundSale.items.length > 0 && foundSale.items.every((item) => item.refundableQty === 0);

  const totalToReturn = returnTotal(selectedReturnItems, returnQtyMap);

  // Se propone el método con el que se cobró la venta
  const suggested = suggestedRefundCode(foundSale?.payments ?? []);
  const refundMethods = refundOptions(methods, foundSale?.payments ?? []);
  const refundMethod = pickMethod(refundMethods, chosenRefundCode ?? suggested);
  const exchangeMethods = activeMethods(methods);
  const exchangeMethod = pickMethod(exchangeMethods, chosenExchangeCode ?? suggested);
  const selectExchangeMethod = (code: string) => {
    setExchangeCode(code);
    setReferenceText('');
  };

  const returnedItems = useMemo(
    () => selectedReturnItems.map((item: SaleItemRow) => ({ variantId: item.variantId, saleItemId: item.saleItemId, quantity: returnQtyMap[item.saleItemId] ?? 0 })),
    [selectedReturnItems, returnQtyMap],
  );

  // Los importes del cambio los calcula el servidor, con las mismas reglas con las que lo registrará
  const quoteContent = useMemo(
    () =>
      step === 'exchange' && foundSale && returnedItems.length > 0 && newItems.length > 0
        ? { branchId, originalSaleId: foundSale.id, returned: returnedItems, newItems: newItems.map(toSaleItem) }
        : null,
    [step, foundSale, returnedItems, newItems, branchId],
  );
  const { quote, isQuoting, quoteError, refreshQuote } = useExchangeQuote(quoteContent);

  /** Los avisos de las reglas del caso de uso se muestran tal cual; el resto, por su código de error. */
  const failureMessage = (err: unknown, fallback: string): string =>
    err instanceof RefundSaleError || err instanceof ExchangeError ? err.message : getErrorMessage(err, fallback);

  // Confirm Refund
  const handleConfirmRefund = useCallback(async () => {
    if (!foundSale || !refundMethod || selectedReturnItems.length === 0) return;
    try {
      await refundSale({ branchId, saleId: foundSale.id, cashSessionId, reason, defaultReason: 'Devolución desde POS', items: returnedItems, paymentMethod: refundMethod.code });
      toast.success(`Devolución procesada: ${formatMoney(totalToReturn)} por ${refundMethod.name}`);
      handleClose();
    } catch (err) {
      toast.error(failureMessage(err, 'Error al procesar la devolución'));
    }
  }, [foundSale, refundMethod, selectedReturnItems, branchId, cashSessionId, reason, returnedItems, totalToReturn, refundSale, handleClose]);

  // Confirm Exchange
  const handleConfirmExchange = useCallback(async () => {
    if (!foundSale || !quote || newItems.length === 0) return;
    try {
      const receipt = await exchangeProducts({
        branchId,
        cashSessionId,
        originalSaleId: foundSale.id,
        returned: returnedItems,
        newLines: newItems,
        reason,
        difference: quote.difference,
        method: exchangeMethod,
        referenceNumber: referenceText,
      });

      const settled = `${formatMoney(Math.abs(receipt.difference))} con ${exchangeMethod?.name ?? 'Efectivo'}`;
      toast.success(
        receipt.difference > 0
          ? `Cambio completado. Cliente paga diferencia: ${settled}`
          : receipt.difference < 0
          ? `Cambio completado. Devolver al cliente: ${settled}`
          : 'Cambio completado. Sin diferencia.',
      );
      handleClose();
      onExchanged?.(receipt);
    } catch (err) {
      // La pantalla sigue abierta: reintentar es seguro, el servidor no repite un cambio ya hecho
      toast.error(failureMessage(err, 'Error al procesar el cambio'), { duration: 10000 });
      void refreshQuote();
    }
  }, [foundSale, quote, newItems, exchangeMethod, referenceText, branchId, cashSessionId, returnedItems, reason, exchangeProducts, handleClose, onExchanged, refreshQuote]);

  const isProcessing = isRefunding || isExchanging;

  return {
    step,
    setStep,
    invoiceInput,
    setInvoiceInput,
    isSearching,
    foundSale,
    setFoundSale,
    returnQtyMap,
    adjustReturnQty,
    selectedReturnItems,
    allItemsFullyRefunded,
    totalToReturn,
    reason,
    setReason,
    ...items,
    quote,
    isQuoting,
    quoteError,
    refundMethods,
    refundMethod,
    setRefundCode,
    exchangeMethods,
    exchangeMethod,
    selectExchangeMethod,
    referenceText,
    setReferenceText,
    handleSearch,
    handleConfirmRefund,
    handleConfirmExchange,
    handleClose,
    isProcessing,
  };
}
