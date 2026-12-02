import { useMutation } from '@tanstack/react-query';
import { purchasesRepository } from '../../infrastructure/dependencies';
import type { ImportValidation, ImportValidationItem } from '../../application/ports/purchases.repository';

export interface UsePurchaseImportOptions {
  onValidateSuccess?: (data: ImportValidation) => void;
  onValidateError?: (error: Error) => void;
}

/** Validación del Excel de ingreso masivo contra el catálogo. El ingreso en sí se registra desde la pantalla de compras. */
export const usePurchaseImport = (options?: UsePurchaseImportOptions) => {
  const validateMutation = useMutation({
    mutationFn: (items: ImportValidationItem[]) => purchasesRepository.validateImport(items),
    onSuccess: (data) => {
      options?.onValidateSuccess?.(data);
    },
    onError: (err: Error) => {
      options?.onValidateError?.(err);
    },
  });

  return {
    validateImport: validateMutation.mutate,
    validateImportAsync: validateMutation.mutateAsync,
    isValidating: validateMutation.isPending,
    validationData: validateMutation.data,
    resetValidation: validateMutation.reset,
  };
};
