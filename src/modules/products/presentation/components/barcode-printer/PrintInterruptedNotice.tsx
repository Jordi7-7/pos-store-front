import React, { useState } from 'react';
import { Minus, Play, Plus, PowerOff, Printer, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PrintInterruptedNoticeProps {
  /** Etiquetas de toda la lista que la web alcanzó a mandar (la impresora puede haber sacado menos). */
  sent: number;
  /** Etiquetas de toda la lista. */
  total: number;
  /** Las que ya habían salido al empezar este envío; el contador parte de ahí. */
  alreadyPrinted: number;
  disabled?: boolean;
  onContinue: (printed: number) => void;
  onDismiss: () => void;
}

const STEPS = [
  { icon: PowerOff, text: 'Apaga y enciende la impresora' },
  { icon: Printer, text: 'Cuenta las etiquetas que salieron de esta lista' },
  { icon: Play, text: 'Escríbelas aquí y continúa' },
];

/** Tras un envío detenido: la persona dice cuántas etiquetas salieron y se continúa desde la siguiente. */
export const PrintInterruptedNotice: React.FC<PrintInterruptedNoticeProps> = ({ sent, total, alreadyPrinted, disabled, onContinue, onDismiss }) => {
  const [value, setValue] = useState(String(alreadyPrinted));
  const last = Math.max(0, total - 1);
  const typed = Math.floor(Number(value));
  const valid = value.trim() !== '' && Number.isFinite(typed) && typed >= 0 && typed <= last;
  const printed = valid ? typed : alreadyPrinted;
  const missing = total - printed;
  const step = (delta: number) => setValue(String(Math.min(last, Math.max(0, (valid ? typed : alreadyPrinted) + delta))));

  return (
    <section role="alert" aria-label="El envío se detuvo" className="shrink-0 space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-foreground">
      <header className="space-y-0.5">
        <h3 className="text-sm font-semibold">La impresión se detuvo</h3>
        <p className="text-xs text-muted-foreground">
          La web mandó {sent} de {total} etiquetas, pero la impresora suele sacar menos de las que recibe. No tienes que empezar de cero.
        </p>
      </header>

      <ol className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-foreground/90">
        {STEPS.map(({ icon: Icon, text }, index) => (
          <li key={text} className="flex items-center gap-1.5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-700">{index + 1}</span>
            <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            {text}
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold">Salieron</span>
          <div className="flex items-center overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
            <button type="button" aria-label="Una etiqueta menos" onClick={() => step(-1)} disabled={disabled} className="cursor-pointer p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50">
              <Minus className="size-3.5" />
            </button>
            <input
              type="number"
              min={0}
              max={last}
              inputMode="numeric"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onFocus={(event) => event.target.select()}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && valid && !disabled) onContinue(typed);
              }}
              disabled={disabled}
              aria-label="Etiquetas que ya salieron"
              aria-invalid={!valid}
              className="w-16 bg-transparent text-center font-mono text-base font-semibold focus:outline-none"
            />
            <button type="button" aria-label="Una etiqueta más" onClick={() => step(1)} disabled={disabled} className="cursor-pointer p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50">
              <Plus className="size-3.5" />
            </button>
          </div>
          <span className="text-xs text-muted-foreground">de {total}</span>
        </div>

        <div className="min-w-32 flex-1 space-y-1">
          <div role="progressbar" aria-label="Etiquetas ya impresas" aria-valuemin={0} aria-valuemax={total} aria-valuenow={printed} className="h-1.5 overflow-hidden rounded-full bg-amber-500/20">
            <div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${total > 0 ? (printed / total) * 100 : 0}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            {valid ? <>Faltan <strong className="font-mono text-foreground">{missing}</strong> {missing === 1 ? 'etiqueta' : 'etiquetas'}</> : <span className="font-medium text-destructive">Escribe un número entre 0 y {last}</span>}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" disabled={!valid || disabled} onClick={() => onContinue(typed)}>
            <Play />
            {valid ? `Imprimir las ${missing} que faltan` : 'Continuar'}
          </Button>
          <Button type="button" size="icon-sm" variant="ghost" onClick={onDismiss} disabled={disabled} aria-label="Cerrar aviso" title="Cerrar aviso">
            <X />
          </Button>
        </div>
      </div>
    </section>
  );
};
