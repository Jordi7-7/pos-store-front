import type { PurchaseEntity } from '../../domain/entities/purchase.entity';
import type { PaginatedResult } from '@/shared/domain/value-objects/paginated';

export interface RegisterPurchaseInput {
  supplierId?: string;
  branchId: string;
  invoiceNumber?: string;
  items: { variantId: string; quantity: number; purchasePrice: number }[];
}

export interface PurchasesQuery {
  branchId?: string;
  startDate?: string;
  endDate?: string;
  supplierId?: string;
  page?: number;
  limit?: number;
}

export interface ImportValidationItem {
  sku: string;
  quantity: number;
}

/** Producto al que corresponde un SKU del archivo. */
export interface ImportVariant {
  id: string;
  sku: string;
  productName: string;
  purchasePrice: number;
}

/** Errores, nombres y productos por SKU (tal como viene en el archivo) tras validar una importación. */
export interface ImportValidation {
  errors: Record<string, string>;
  names: Record<string, string>;
  variants: Record<string, ImportVariant>;
}

/** Puerto de salida: compras de mercancía y la validación de su importación masiva. */
export interface PurchasesRepository {
  list(query?: PurchasesQuery): Promise<PaginatedResult<PurchaseEntity>>;
  register(input: RegisterPurchaseInput): Promise<PurchaseEntity>;
  cancel(id: string): Promise<void>;
  validateImport(items: ImportValidationItem[]): Promise<ImportValidation>;
}
