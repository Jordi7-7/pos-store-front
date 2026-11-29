import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Loader2, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { APP_PERMISSIONS } from '@/constants/permissions';
import { useAuthStore } from '@/modules/auth/presentation/stores/useAuthStore';
import { PAYMENT_METHOD_TYPE_LABEL, PaymentMethod, PaymentMethodType } from '@/shared/domain/enums/payments';
import type { PaymentMethodEntity } from '../../domain/entities/payment-method.entity';
import { CREATABLE_PAYMENT_METHOD_TYPES, isCash, MAX_PAYMENT_METHOD_NAME, movedMethod } from '../../domain/rules/payment-methods';
import { usePaymentMethodMutations, usePaymentMethods } from '../hooks/usePaymentMethods';
import { PaymentMethodIcon } from './PaymentMethodPicker';

const CHECKBOX = 'size-4 accent-primary cursor-pointer disabled:cursor-not-allowed';

/** Formulario de alta o de cambio de nombre. */
function MethodDialog({ method, onClose }: { method: PaymentMethodEntity | null; onClose: () => void }) {
  const { create, update, isSaving } = usePaymentMethodMutations();
  const [name, setName] = useState(method?.name ?? '');
  const [type, setType] = useState<PaymentMethodType>(PaymentMethodType.TRANSFER);
  const [requiresReference, setRequiresReference] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    try {
      if (method) await update({ id: method.id, input: { name: name.trim() } });
      else await create({ name: name.trim(), type, requiresReference });
      onClose();
    } catch {
      // El aviso ya lo dio la mutación; el formulario queda abierto para corregir
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">{method ? 'Cambiar nombre' : 'Nuevo método de pago'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <Field>
            <FieldLabel className="text-[13px] font-medium" htmlFor="payment-method-name">Nombre</FieldLabel>
            <Input id="payment-method-name" autoFocus required maxLength={MAX_PAYMENT_METHOD_NAME} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Transferencia bancaria" />
          </Field>
          {!method && (
            <>
              <Field>
                <FieldLabel className="text-[13px] font-medium" htmlFor="payment-method-type">Tipo</FieldLabel>
                <select
                  id="payment-method-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as PaymentMethodType)}
                  className="h-9 w-full rounded-lg border border-border-card bg-bg-card px-3 text-sm text-secondary"
                >
                  {CREATABLE_PAYMENT_METHOD_TYPES.map((option) => (
                    <option key={option} value={option}>{PAYMENT_METHOD_TYPE_LABEL[option]}</option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">El tipo no se puede cambiar después. Solo el efectivo entra a la caja.</p>
              </Field>
              <label className="flex items-center gap-2 text-[13px] font-medium text-secondary">
                <input type="checkbox" className={CHECKBOX} checked={requiresReference} onChange={(e) => setRequiresReference(e.target.checked)} />
                Pedir número de referencia al cobrar
              </label>
            </>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={isSaving || !name.trim()}>
              {isSaving && <Loader2 className="animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Configuración → Métodos de pago: cuáles ofrece la tienda, en qué orden y cuáles piden referencia. */
export const PaymentMethodsSettings: React.FC = () => {
  const { methods, isLoading, isError, refetch } = usePaymentMethods();
  const { update, reorder, isSaving } = usePaymentMethodMutations();
  const canEdit = useAuthStore((state) => state.can(APP_PERMISSIONS.SETTINGS_EDIT));
  const [editing, setEditing] = useState<PaymentMethodEntity | 'new' | null>(null);

  const change = (method: PaymentMethodEntity, input: { isActive?: boolean; requiresReference?: boolean }) => {
    // El aviso del error ya lo da la mutación
    void update({ id: method.id, input }).catch(() => undefined);
  };
  const move = (id: string, step: -1 | 1) => {
    void reorder(movedMethod(methods.map((m) => m.id), id, step)).catch(() => undefined);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }
  // Con la lista de respaldo no se puede administrar: sus identificadores no existen en el servidor
  if (isError) {
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p className="text-sm text-destructive">No se pudieron cargar los métodos de pago.</p>
        <Button type="button" variant="outline" onClick={() => void refetch()}>Reintentar</Button>
      </div>
    );
  }

  return (
    <Card className="border border-border-card shadow-sm">
      <CardHeader className="pb-4 flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base font-semibold text-secondary">Métodos de pago</CardTitle>
          <CardDescription className="text-xs mt-0.5">Los activos aparecen al cobrar, en este orden. Solo el efectivo cuenta en la caja.</CardDescription>
        </div>
        {canEdit && (
          <Button type="button" size="sm" onClick={() => setEditing('new')}>
            <Plus />
            Nuevo método
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border-card rounded-lg border border-border-card">
          {methods.map((method, index) => (
            <li key={method.id} aria-label={method.name} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
              <div className="flex min-w-48 flex-1 items-center gap-2">
                <PaymentMethodIcon type={method.type} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-secondary">{method.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {PAYMENT_METHOD_TYPE_LABEL[method.type]}
                    {isCash(method) ? ' · siempre activo, entra a la caja' : ''}
                  </p>
                </div>
                {!method.isActive && <Badge variant="outline">Desactivado</Badge>}
              </div>

              <label className="flex items-center gap-2 text-[13px] text-secondary">
                <input
                  type="checkbox"
                  className={CHECKBOX}
                  checked={method.requiresReference}
                  disabled={!canEdit || isSaving || isCash(method)}
                  onChange={(e) => change(method, { requiresReference: e.target.checked })}
                />
                Pide referencia
              </label>
              <label className="flex items-center gap-2 text-[13px] text-secondary">
                <input
                  type="checkbox"
                  className={CHECKBOX}
                  checked={method.isActive}
                  disabled={!canEdit || isSaving || isCash(method)}
                  onChange={(e) => change(method, { isActive: e.target.checked })}
                />
                Activo
              </label>

              {canEdit && (
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Subir ${method.name}`} disabled={isSaving || index === 0} onClick={() => move(method.id, -1)}>
                    <ArrowUp />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Bajar ${method.name}`} disabled={isSaving || index === methods.length - 1} onClick={() => move(method.id, 1)}>
                    <ArrowDown />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Cambiar nombre de ${method.name}`} onClick={() => setEditing(method)}>
                    <Edit2 />
                  </Button>
                </div>
              )}

              {method.code === PaymentMethod.TARJETA && method.requiresReference && (
                <p role="alert" className="basis-full text-xs text-amber-600">
                  La aplicación móvil instalada todavía no envía referencia: sus ventas con tarjeta serán rechazadas.
                </p>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
      {editing && <MethodDialog method={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Card>
  );
};
