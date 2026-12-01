import { createFileRoute } from '@tanstack/react-router';
import { guardRoute } from '@/modules/auth/presentation/hooks/route-guard';
import { useCategories } from '@/modules/products';
import { StockPhotosView } from '@/modules/reports/presentation/components/stock-photos/StockPhotosView';
import { useLayoutContext } from '@/providers/LayoutContext';

export const Route = createFileRoute('/_layout/reportes/inventario-fotos')({
  beforeLoad: () => guardRoute('/reportes/inventario-fotos'),
  component: StockPhotosRoute,
});

function StockPhotosRoute() {
  const { selectedBranchId, selectedBranchName } = useLayoutContext();
  const { categories } = useCategories();
  return <StockPhotosView selectedBranchId={selectedBranchId || undefined} selectedBranchName={selectedBranchName} categories={categories} />;
}
