import React from 'react';
import { ArrowLeftRight, Banknote, CreditCard, Wallet } from 'lucide-react';
import { PaymentMethodType } from '@/shared/domain/enums/payments';
import type { PaymentMethodEntity } from '../../domain/entities/payment-method.entity';

const LOOK: Record<PaymentMethodType, { icon: typeof Banknote; color: string }> = {
  [PaymentMethodType.CASH]: { icon: Banknote, color: 'text-emerald-600 bg-emerald-500/10' },
  [PaymentMethodType.CARD]: { icon: CreditCard, color: 'text-blue-600 bg-blue-500/10' },
  [PaymentMethodType.TRANSFER]: { icon: ArrowLeftRight, color: 'text-violet-600 bg-violet-500/10' },
  [PaymentMethodType.OTHER]: { icon: Wallet, color: 'text-amber-600 bg-amber-500/10' },
};

/** El icono de un tipo de método, con su color. */
export const PaymentMethodIcon: React.FC<{ type: PaymentMethodType; className?: string }> = ({ type, className = 'w-4 h-4' }) => {
  const { icon: Icon, color } = LOOK[type];
  return (
    <span className={`inline-flex p-1 rounded ${color}`}>
      <Icon className={className} />
    </span>
  );
};

interface PaymentMethodPickerProps {
  methods: readonly PaymentMethodEntity[];
  selectedCode: string | undefined;
  onSelect: (code: string) => void;
  /** Nombre del grupo, p. ej. «Método de pago» o «¿Cómo devuelves el dinero?». */
  label: string;
}

/** Elegir un método con un clic, sin desplegable. */
export const PaymentMethodPicker: React.FC<PaymentMethodPickerProps> = ({ methods, selectedCode, onSelect, label }) => (
  <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2">
    {methods.map((method) => {
      const active = selectedCode === method.code;
      return (
        <button
          key={method.code}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onSelect(method.code)}
          className={`min-h-10 min-w-0 rounded-lg border-2 px-2 text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
            active ? 'border-primary bg-primary/10 text-secondary shadow-xs' : 'border-border-card bg-bg-dark/40 text-neutral hover:text-secondary hover:border-primary/40'
          }`}
        >
          <PaymentMethodIcon type={method.type} />
          <span className="truncate">{method.name}</span>
        </button>
      );
    })}
  </div>
);

/** El número de comprobante de un pago; solo se muestra si el método lo exige. */
export const PaymentReferenceInput: React.FC<{ method: PaymentMethodEntity | undefined; value: string; onChange: (value: string) => void; inputRef?: React.Ref<HTMLInputElement> }> = ({
  method,
  value,
  onChange,
  inputRef,
}) =>
  method?.requiresReference ? (
    <input
      ref={inputRef}
      type="text"
      maxLength={100}
      aria-label="Número de referencia"
      placeholder={`Referencia de ${method.name}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full h-9 bg-bg-dark border-2 border-border-card rounded-lg px-3 text-sm text-secondary focus:outline-none focus:border-primary placeholder-neutral"
    />
  ) : null;
