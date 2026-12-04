import React, { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useVariantSearch, type PosVariableProductEntity } from '@/modules/products';
import { getErrorMessage } from '@/shared/presentation/formatting/error-messages';
import { DiscountType } from '@/modules/sales/domain/enums';
import { computeLineDiscount } from '../../../domain/rules/cart-rules';
import { combinationLabel, readExchangeScan } from '../../../domain/rules/exchange-scan';
import type { CartProductRef, CartVariantRef } from '../../../domain/entities/cart-item';
import { formatMoney, type NewExchangeItem } from '../../components/pos/exchange-return/exchange-return.types';

/** Las prendas que se lleva el cliente en un cambio: escanearlas, elegir variante, cantidades y descuentos. */
export function useExchangeNewItems(branchId: string) {
  const { searchPos } = useVariantSearch();
  const [newItems, setNewItems] = useState<NewExchangeItem[]>([]);
  const [scanInput, setScanInput] = useState('');
  const [isScanLoading, setIsScanLoading] = useState(false);
  const scanRef = useRef<HTMLInputElement>(null);
  /** Producto escaneado por su SKU base, a la espera de que se elija la variante. */
  const [variantChoice, setVariantChoice] = useState<PosVariableProductEntity | null>(null);

  const reset = useCallback(() => {
    setNewItems([]);
    setScanInput('');
    setVariantChoice(null);
  }, []);

  const focusScan = useCallback(() => {
    setTimeout(() => {
      const active = document.activeElement;
      // No le quita el cursor a otro campo que el cajero ya esté usando (p. ej. la referencia a medio escribir)
      if (active instanceof HTMLElement && active !== scanRef.current && active.matches('input, textarea, select, [contenteditable="true"]')) return;
      scanRef.current?.focus();
    }, 100);
  }, []);

  const addNewItem = useCallback((item: Omit<NewExchangeItem, 'quantity'>) => {
    setNewItems((prev) => {
      const existing = prev.find((x) => x.variantId === item.variantId);
      if (existing) {
        return prev.map((x) => (x.variantId === item.variantId ? { ...x, quantity: x.quantity + 1 } : x));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    toast.success(`${item.productName} agregado`);
  }, []);

  const handleScanKeyPress = useCallback(
    async (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return;
      const code = scanInput.trim();
      if (!code) return;
      setScanInput('');
      setIsScanLoading(true);
      let choosing = false;
      try {
        const scan = readExchangeScan(await searchPos(code, branchId), code);
        if (scan.kind === 'choose') {
          choosing = true;
          setVariantChoice(scan.product);
        } else if (scan.kind === 'variant') {
          const { variant } = scan;
          addNewItem({
            variantId: variant.id,
            productName: variant.productName,
            sku: variant.sku,
            attributes: combinationLabel(variant.attributes),
            price: variant.salePrice,
          });
        } else {
          toast.error(scan.kind === 'ambiguous' ? `El código "${code}" es de varios productos. Escribe el SKU de la prenda.` : `Producto no encontrado: ${code}`);
        }
      } catch (error) {
        toast.error(getErrorMessage(error, `No se pudo buscar el código "${code}".`));
      } finally {
        setIsScanLoading(false);
        // Con la elección abierta el foco es suyo
        if (!choosing) focusScan();
      }
    },
    [scanInput, branchId, searchPos, addNewItem, focusScan],
  );

  /** La variante elegida de un producto escaneado por su SKU base. */
  const handleChooseVariant = useCallback(
    (product: CartProductRef, variant: CartVariantRef) => {
      addNewItem({
        variantId: variant.id,
        productName: product.name,
        sku: variant.sku,
        attributes: combinationLabel(variant.attributes),
        price: variant.salePrice,
      });
    },
    [addNewItem],
  );

  const closeVariantChoice = useCallback(() => {
    setVariantChoice(null);
    focusScan();
  }, [focusScan]);

  const adjustNewItemQty = useCallback((variantId: string, delta: number) => {
    setNewItems((prev) =>
      prev
        .map((x) => (x.variantId === variantId ? { ...x, quantity: x.quantity + delta } : x))
        .filter((x) => x.quantity > 0),
    );
  }, []);

  const removeNewItem = useCallback((variantId: string) => {
    setNewItems((prev) => prev.filter((x) => x.variantId !== variantId));
  }, []);

  const handleUpdateNewItemDiscount = useCallback((variantId: string, type: DiscountType, inputVal: number) => {
    const target = newItems.find((item) => item.variantId === variantId);
    if (!target) return;

    const result = computeLineDiscount(target.price, type, inputVal);
    if (result.clamped === 'MAX_PERCENT') toast.warning('El descuento por producto no puede superar el 100%');
    if (result.clamped === 'ABOVE_PRICE') {
      toast.warning(`El precio de venta no puede superar el precio original (${formatMoney(target.price)})`);
    }
    setNewItems((prev) =>
      prev.map((item) =>
        item.variantId === variantId
          ? { ...item, discountType: result.discountType, discountRate: result.discountRate, discountAmount: result.discountAmount }
          : item,
      ),
    );
  }, [newItems]);

  return {
    newItems,
    scanInput,
    setScanInput,
    isScanLoading,
    scanRef,
    handleScanKeyPress,
    variantChoice,
    handleChooseVariant,
    closeVariantChoice,
    adjustNewItemQty,
    removeNewItem,
    handleUpdateNewItemDiscount,
    reset,
  };
}
