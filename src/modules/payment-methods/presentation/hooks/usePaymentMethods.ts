import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTenantId } from '@/modules/auth/presentation/hooks/useSession';
import { getErrorMessage } from '@/shared/presentation/formatting/error-messages';
import type { CreatePaymentMethodInput, UpdatePaymentMethodInput } from '../../application/ports/payment-methods.repository';
import type { PaymentMethodEntity } from '../../domain/entities/payment-method.entity';
import { DEFAULT_PAYMENT_METHODS, sortedMethods } from '../../domain/rules/payment-methods';
import { paymentMethodsRepository } from '../../infrastructure/dependencies';

const QUERY_KEY = 'payment-methods';

/**
 * Los métodos de la tienda. Mientras no llegan (o si no se pueden consultar) se ofrecen efectivo y tarjeta, que el
 * servidor acepta siempre: la caja no se detiene.
 */
export function usePaymentMethods() {
  const tenantId = useTenantId();
  const query = useQuery<PaymentMethodEntity[], Error>({
    queryKey: [QUERY_KEY, tenantId],
    queryFn: () => paymentMethodsRepository.list(),
    enabled: !!tenantId,
    staleTime: 60_000,
  });
  const loaded = query.data && query.data.length > 0 ? query.data : undefined;
  return {
    methods: loaded ? sortedMethods(loaded) : [...DEFAULT_PAYMENT_METHODS],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

/** Alta, cambios y orden desde Configuración. Los errores se explican por su código. */
export function usePaymentMethodMutations() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
  const options = (success: string) => ({
    onSuccess: () => {
      toast.success(success);
    },
    onError: (error: Error) => {
      toast.error(getErrorMessage(error, 'No se pudo guardar el método de pago.'));
    },
    // También tras un error: la lista pudo cambiar en otro equipo
    onSettled: refresh,
  });

  const create = useMutation({ mutationFn: (input: CreatePaymentMethodInput) => paymentMethodsRepository.create(input), ...options('Método de pago creado.') });
  const update = useMutation({ mutationFn: ({ id, input }: { id: string; input: UpdatePaymentMethodInput }) => paymentMethodsRepository.update(id, input), ...options('Cambios guardados.') });
  const reorder = useMutation({ mutationFn: (ids: string[]) => paymentMethodsRepository.reorder(ids), ...options('Orden guardado.') });

  return {
    create: create.mutateAsync,
    update: update.mutateAsync,
    reorder: reorder.mutateAsync,
    isSaving: create.isPending || update.isPending || reorder.isPending,
  };
}
