import type { ProductSaleRow, SalesCostReportRow, ValuedInventoryPage } from '../../domain/entities/report.entity';
import type { StockPhotoPage } from '../../domain/entities/stock-photo.entity';
import type { PhotoPresenceFilter, StockPhotoFilter } from '../../domain/enums/stock-photo.enums';

export interface StockPhotosQuery {
  branchId?: string;
  categoryIds?: string[];
  search?: string;
  stockFilter?: StockPhotoFilter;
  /** Tope de «poco stock». */
  lowStockMax?: number;
  photoFilter?: PhotoPresenceFilter;
  /** Sin `page` y `limit` llegan todos los productos. */
  page?: number;
  limit?: number;
}

/** Puerto de salida: informes de gestión en el servidor. */
export interface ReportsRepository {
  salesCost(startDate: string, endDate: string, branchId?: string): Promise<SalesCostReportRow[]>;
  productSales(startDate: string, endDate: string, branchId?: string): Promise<ProductSaleRow[]>;
  valuedInventory(params?: { page?: number; limit?: number; branchId?: string }): Promise<ValuedInventoryPage>;
  /** Existencias por producto con sus fotos. Nunca trae el costo. */
  stockPhotos(query: StockPhotosQuery): Promise<StockPhotoPage>;
  /** El archivo de una foto, para meterlo en un PDF o un Excel. */
  productPhoto(imageId: string): Promise<Blob>;
}
