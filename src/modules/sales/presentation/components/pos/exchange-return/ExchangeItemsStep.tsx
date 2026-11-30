import { DiscountType } from '@/modules/sales/domain/enums';
import React from 'react';
import {
  Barcode,
  Minus,
  Plus,
  Trash2,
  Percent,
  DollarSign,
  Loader2,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import type { SaleItemRow, NewExchangeItem } from './exchange-return.types';
import { formatMoney } from './exchange-return.types';
import { refundAmount } from '../../../../domain/rules/exchange-rules';
import type { ExchangeQuoteEntity } from '../../../../domain/entities/exchange.entity';
import { Money } from '@/shared/domain/value-objects/money';
import { useCurrencySymbol } from '@/modules/auth/presentation/hooks/useCurrencySymbol';
import { PaymentMethodPicker, PaymentReferenceInput, type PaymentMethodEntity } from '@/modules/payment-methods';

/** Lo que dice la cotización de una prenda nueva: puede venir en varias líneas (parte al precio pagado y parte no). */
function priceOf(quote: ExchangeQuoteEntity | undefined, variantId: string) {
  const lines = quote?.lines.filter((line) => line.variantId === variantId);
  if (!lines?.length) return undefined;
  return {
    total: Money.sum(lines.map((line) => Money.of(line.total))).toNumber(),
    keptUnits: lines.filter((line) => line.keepsPaidPrice).reduce((units, line) => units + line.quantity, 0),
  };
}

interface ExchangeItemsStepProps {
  selectedReturnItems: SaleItemRow[];
  returnQtyMap: Record<string, number>;
  newItems: NewExchangeItem[];
  scanInput: string;
  onChangeScanInput: (val: string) => void;
  onScanKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  isScanLoading: boolean;
  scanRef: React.RefObject<HTMLInputElement | null>;
  onAdjustNewItemQty: (variantId: string, delta: number) => void;
  onRemoveNewItem: (variantId: string) => void;
  onUpdateNewItemDiscount: (variantId: string, type: DiscountType, inputVal: number) => void;
  /** Importes según el servidor; sin ellos todavía no se puede confirmar. */
  quote: ExchangeQuoteEntity | undefined;
  isQuoting: boolean;
  quoteError: string | null;
  reason: string;
  onChangeReason: (val: string) => void;
  onConfirmExchange: () => void;
  isProcessing: boolean;
  methods: PaymentMethodEntity[];
  selectedMethod: PaymentMethodEntity | undefined;
  onSelectMethod: (code: string) => void;
  referenceText: string;
  onChangeReferenceText: (text: string) => void;
}

export const ExchangeItemsStep: React.FC<ExchangeItemsStepProps> = ({
  selectedReturnItems,
  returnQtyMap,
  newItems,
  scanInput,
  onChangeScanInput,
  onScanKeyDown,
  isScanLoading,
  scanRef,
  onAdjustNewItemQty,
  onRemoveNewItem,
  onUpdateNewItemDiscount,
  quote,
  isQuoting,
  quoteError,
  reason,
  onChangeReason,
  onConfirmExchange,
  isProcessing,
  methods,
  selectedMethod,
  onSelectMethod,
  referenceText,
  onChangeReferenceText,
}) => {
  const currencySymbol = useCurrencySymbol();
  const difference = quote?.difference ?? 0;
  return (
    <div className="flex flex-col gap-3">
      {/* Returned items (negative) */}
      <div>
 <p className="text-xs text-rose-400 font-semibold mb-1.5">Prendas que devuelve</p>
        <div className="flex flex-col gap-1.5">
          {selectedReturnItems.map((item: SaleItemRow) => (
            <div key={item.saleItemId} className="flex items-center justify-between rounded-lg bg-rose-500/8 border border-rose-500/20 px-3.5 py-2.5">
              <div className="min-w-0 pr-3">
                <p className="text-sm font-semibold text-foreground">{item.productName}</p>
                <div className="flex items-center gap-2 flex-wrap mt-0.5">
                  {item.sku && (
                    <span className="text-xs font-mono font-medium px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400">
                      SKU: {item.sku}
                    </span>
                  )}
                  {item.attributes && <span className="text-xs text-muted-foreground">{item.attributes}</span>}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-muted-foreground">×{returnQtyMap[item.saleItemId] ?? 0}</p>
                <p className="text-sm font-semibold text-rose-500">-{formatMoney(refundAmount(item, returnQtyMap[item.saleItemId] ?? 0))}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* New items scanner */}
      <div>
 <p className="text-xs text-indigo-400 font-semibold mb-1.5">Prendas que lleva</p>
        <div className="relative flex gap-2 mb-2">
          <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            ref={scanRef}
            autoFocus
            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-muted border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-400"
            placeholder="Escanear código de barras…"
            value={scanInput}
            onChange={(e) => onChangeScanInput(e.target.value)}
            onKeyDown={onScanKeyDown}
          />
          {isScanLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />}
        </div>

        {newItems.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {newItems.map((item) => {
              const discountType = item.discountType || DiscountType.PERCENTAGE;
              const discountRate = item.discountRate || 0;
              const unitDiscount = item.discountAmount || 0;
              const priced = priceOf(quote, item.variantId);
              // Con todas sus unidades cubiertas por lo devuelto, un descuento no cambiaría nada
              const allKept = priced !== undefined && priced.keptUnits >= item.quantity;

              return (
                <div key={item.variantId} className="flex items-center gap-3 rounded-lg bg-indigo-500/8 border border-indigo-500/20 px-3.5 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">{item.productName}</p>
                    <div className="flex items-center gap-2 flex-wrap mt-0.5">
                      {item.sku && (
                        <span className="text-xs font-mono font-medium px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                          SKU: {item.sku}
                        </span>
                      )}
                      {item.attributes && <span className="text-xs text-muted-foreground">{item.attributes}</span>}
                      {/* El precio de lista queda tachado si no es lo que se va a cobrar */}
                      <span className={`text-xs font-mono text-muted-foreground ${allKept ? 'line-through' : ''}`}>· {formatMoney(item.price)} c/u</span>
                      {unitDiscount > 0 && !allKept && (
                        <span className="text-xs font-mono text-emerald-400 font-medium">
                          (-{formatMoney(unitDiscount * item.quantity)})
                        </span>
                      )}
                    </div>
                    {priced !== undefined && priced.keptUnits > 0 && (
                      <p className="mt-1 text-xs font-medium text-emerald-600">
                        {allKept ? 'Mismo producto: se respeta lo pagado' : `${priced.keptUnits} de ${item.quantity} con el precio ya pagado`}
                      </p>
                    )}
                  </div>

                  {/* Discount pill */}
                  {!allKept && <div
                    className="flex items-center bg-background/80 border border-border rounded-lg h-7 px-1 shadow-xs shrink-0"
                    title={discountType === DiscountType.PERCENTAGE ? 'Descuento (%)' : `Precio Especial (${currencySymbol})`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const nextType = discountType === DiscountType.PERCENTAGE ? DiscountType.AMOUNT : DiscountType.PERCENTAGE;
                        const nextVal = nextType === DiscountType.AMOUNT ? item.price : 0;
                        onUpdateNewItemDiscount(item.variantId, nextType, nextVal);
                      }}
                      className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
                      title={discountType === DiscountType.PERCENTAGE ? `Cambiar a Precio Fijo (${currencySymbol})` : 'Cambiar a Porcentaje (%)'}
                    >
                      {discountType === DiscountType.PERCENTAGE ? (
                        <Percent className="w-2.5 h-2.5 text-blue-400 font-bold" />
                      ) : (
                        <DollarSign className="w-2.5 h-2.5 text-emerald-400 font-bold" />
                      )}
                    </button>
                    <input
                      type="number"
                      placeholder="0"
                      min="0"
                      step={discountType === DiscountType.PERCENTAGE ? '1' : '0.01'}
                      value={discountRate === 0 ? '' : discountRate}
                      onChange={(e) => {
                        const val = Math.max(0, parseFloat(e.target.value) || 0);
                        onUpdateNewItemDiscount(item.variantId, discountType, val);
                      }}
                      className="w-10 h-6 text-xs font-mono text-right bg-transparent text-foreground focus:outline-none pr-0.5"
                    />
                  </div>}

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAdjustNewItemQty(item.variantId, -1)}
                      className="w-6 h-6 rounded bg-background border border-border flex items-center justify-center hover:bg-muted cursor-pointer"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold tabular-nums text-indigo-400">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onAdjustNewItemQty(item.variantId, +1)}
                      className="w-6 h-6 rounded bg-background border border-border flex items-center justify-center hover:bg-muted cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-indigo-400 shrink-0 w-16 text-right">{priced ? `+${formatMoney(priced.total)}` : '…'}</p>
                  <button
                    type="button"
                    onClick={() => onRemoveNewItem(item.variantId)}
                    className="text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {newItems.length === 0 && (
          <div className="rounded-lg border border-dashed border-border py-6 flex flex-col items-center gap-1.5 text-muted-foreground">
            <Barcode className="w-5 h-5 opacity-40" />
            <p className="text-xs">Escanea los nuevos artículos</p>
          </div>
        )}
      </div>

      {/* Difference summary */}
      {newItems.length > 0 && quoteError && (
        <p role="alert" className="flex items-center gap-2 text-xs text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {quoteError}
        </p>
      )}
      {newItems.length > 0 && !quote && isQuoting && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Calculando los importes…
        </p>
      )}
      {newItems.length > 0 && quote && (
        <div className={`rounded-xl px-4 py-3 border ${
          difference > 0
            ? 'bg-emerald-500/10 border-emerald-500/25'
            : difference < 0
            ? 'bg-rose-500/10 border-rose-500/25'
            : 'bg-muted/50 border-border'
        }`}>
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Devuelto</span>
            <span className="text-rose-500 font-medium">-{formatMoney(quote.returnedTotal)}</span>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mb-2">
            <span>Nuevos artículos</span>
            <span className="text-indigo-400 font-medium">+{formatMoney(quote.newTotal)}</span>
          </div>
          <div aria-label="Diferencia del cambio" className="flex justify-between items-center border-t border-border pt-2">
            <p className="text-sm font-semibold text-foreground">
              {difference > 0 ? 'Cliente paga' : difference < 0 ? 'Devolver al cliente' : 'Sin diferencia'}
            </p>
            <p className={`text-lg font-bold ${
              difference > 0 ? 'text-emerald-500' : difference < 0 ? 'text-rose-500' : 'text-foreground'
            }`}>
              {formatMoney(Math.abs(difference))}
            </p>
          </div>
        </div>
      )}

      {newItems.length === 0 && (
        <div className="flex items-center gap-2 text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Escanea al menos una prenda nueva para completar el cambio.
        </div>
      )}

      {newItems.length > 0 && difference !== 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-semibold">
            {difference < 0 ? '¿Cómo devuelves la diferencia?' : '¿Cómo se paga la diferencia?'}
          </p>
          <PaymentMethodPicker methods={methods} selectedCode={selectedMethod?.code} onSelect={onSelectMethod} label="Método de la diferencia" />
          {/* La referencia es del dinero que entra: si el cliente no paga, no hay ninguna */}
          {difference > 0 && <PaymentReferenceInput method={selectedMethod} value={referenceText} onChange={onChangeReferenceText} />}
        </div>
      )}

      {/* Reason input for exchange */}
      {newItems.length > 0 && (
        <div>
 <label className="text-xs text-muted-foreground font-semibold block mb-1.5">
            Razón del cambio
          </label>
          <textarea
            rows={2}
            className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-400 resize-none"
            placeholder="Ej: Cambio de talla, cambio de color…"
            value={reason}
            onChange={(e) => onChangeReason(e.target.value)}
          />
        </div>
      )}

      <button
        type="button"
        onClick={onConfirmExchange}
        disabled={isProcessing || isQuoting || !quote || newItems.length === 0}
        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50 transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
      >
        {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
        Confirmar Cambio
      </button>
    </div>
  );
};
