export interface StockPhoto {
  id: string;
  url: string;
}

export interface StockPhotoOption {
  name: string;
  value: string;
  sortOrder: number;
}

export interface StockPhotoVariant {
  variantId: string;
  sku: string;
  attributes: StockPhotoOption[];
  quantity: number;
  salePrice: number;
  photo: StockPhoto | null;
  /** Detalle por sucursal; vacío cuando se consulta una sola. */
  branches: Array<{ branchId: string; quantity: number }>;
}

export interface StockPhotoProduct {
  productId: string;
  name: string;
  baseSku: string | null;
  categoryName: string | null;
  variants: StockPhotoVariant[];
}

export interface StockPhotoBranch {
  id: string;
  name: string;
}

export interface StockPhotoMeta {
  /** Productos que cumplen los filtros (la paginación es por producto). */
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalVariants: number;
  totalQuantity: number;
  branches: StockPhotoBranch[];
}

export interface StockPhotoPage {
  data: StockPhotoProduct[];
  meta: StockPhotoMeta;
}
