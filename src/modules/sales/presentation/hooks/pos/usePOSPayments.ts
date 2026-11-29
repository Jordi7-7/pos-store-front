import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { activeMethods, pickMethod, referenceProblem, type PaymentMethodEntity } from '@/modules/payment-methods';
import { PaymentMethodType } from '@/shared/domain/enums/payments';
import { roundMoney } from '@/shared/domain/value-objects/money';
import { cashChange, exceedsWithoutCash, type AddedPayment } from '../../../domain/rules/payment-entry';
import { remainingToPay } from '../../../domain/rules/sale-pricing';

export type { AddedPayment };

/** Pagos que el cajero va añadiendo a la venta, con los métodos de la tienda, y lo que falta por cubrir. */
export function usePOSPayments(cartTotal: number, storeMethods: readonly PaymentMethodEntity[]) {
  const [addedPayments, setAddedPayments] = useState<AddedPayment[]>([]);
  const [chosenCode, setSelectedMethod] = useState<string>();
  const [customAmountText, setCustomAmountText] = useState('');
  const [referenceText, setReferenceText] = useState('');
  const referenceInputRef = useRef<HTMLInputElement>(null);

  const methods = useMemo(() => activeMethods(storeMethods), [storeMethods]);
  const selectedMethod = pickMethod(methods, chosenCode);

  const paymentAmounts = useMemo(() => addedPayments.map((p) => p.amount), [addedPayments]);
  const amountPaid = useMemo(() => roundMoney(paymentAmounts.reduce((sum, amount) => sum + amount, 0)), [paymentAmounts]);
  const remaining = useMemo(() => remainingToPay(cartTotal, paymentAmounts), [cartTotal, paymentAmounts]);

  const selectMethod = (code: string) => {
    setSelectedMethod(code);
    setReferenceText('');
  };

  const add = (amount: number) => {
    if (!selectedMethod) return;
    const missing = referenceProblem(selectedMethod, referenceText);
    if (missing) {
      toast.warning(missing);
      referenceInputRef.current?.focus();
      return;
    }
    if (selectedMethod.type !== PaymentMethodType.CASH && amount > remaining) {
      toast.warning('Solo el efectivo permite recibir más de lo que falta y dar cambio.');
      return;
    }
    setAddedPayments([
      ...addedPayments,
      {
        paymentMethod: selectedMethod.code,
        name: selectedMethod.name,
        type: selectedMethod.type,
        amount,
        ...(selectedMethod.requiresReference ? { referenceNumber: referenceText.trim() } : {}),
      },
    ]);
    setCustomAmountText('');
    setReferenceText('');
  };

  const handleAddPayment = () => {
    const amount = parseFloat(customAmountText);
    if (isNaN(amount) || amount <= 0) {
      toast.warning('Ingresa un monto de pago válido.');
      return;
    }
    if (remaining <= 0) {
      toast.warning('La venta ya está totalmente pagada.');
      return;
    }
    add(roundMoney(amount));
  };

  /** Cobra de una vez lo que falta con el método elegido (el caso más común: el cliente paga justo). */
  const handleAddExactPayment = () => {
    if (remaining <= 0) {
      toast.warning('La venta ya está totalmente pagada.');
      return;
    }
    add(roundMoney(remaining));
  };

  const handleRemovePayment = (index: number) => setAddedPayments(addedPayments.filter((_, idx) => idx !== index));
  const resetPayments = () => {
    setAddedPayments([]);
    setReferenceText('');
  };

  return {
    methods,
    addedPayments,
    selectedMethod,
    setSelectedMethod: selectMethod,
    customAmountText,
    setCustomAmountText,
    referenceText,
    setReferenceText,
    referenceInputRef,
    amountPaid,
    remaining,
    change: cashChange(cartTotal, addedPayments),
    nonCashExcess: exceedsWithoutCash(cartTotal, addedPayments),
    handleAddPayment,
    handleAddExactPayment,
    handleRemovePayment,
    resetPayments,
  };
}
