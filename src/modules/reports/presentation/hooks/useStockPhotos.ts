import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTenantId } from '@/modules/auth/presentation/hooks/useSession';
import type { StockPhotosQuery } from '../../application/ports/reports.repository';
import { reportsRepository } from '../../infrastructure/dependencies';

/** La página del inventario con fotos que se ve en pantalla. */
export function useStockPhotos(query: StockPhotosQuery) {
  const tenantId = useTenantId();
  return useQuery({
    queryKey: ['reports', tenantId, 'stock-photos', query],
    queryFn: () => reportsRepository.stockPhotos(query),
    enabled: !!tenantId,
    // Las existencias cambian con cada venta: se piden de nuevo al volver a la pantalla
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}
