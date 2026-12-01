import React, { useState } from 'react';
import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useFormatters } from '@/modules/auth/presentation/hooks/useFormatters';
import { useTenant } from '@/modules/auth/presentation/hooks/useSession';
import { PageHeader } from '@/shared/presentation/components/PageHeader';
import { PaginationControls } from '@/shared/presentation/components/PaginationControls';
import { getErrorMessage } from '@/shared/presentation/formatting/error-messages';
import { buildStockCards } from '../../../domain/rules/stock-cards';
import { useStockPhotoExport } from '../../hooks/useStockPhotoExport';
import { useStockPhotoFilters } from '../../hooks/useStockPhotoFilters';
import { useStockPhotos } from '../../hooks/useStockPhotos';
import { filtersText } from '../../view-models/stock-photos.view-model';
import { StockPhotoCard } from './StockPhotoCard';
import { StockPhotoToolbar, type StockPhotoViewOptions } from './StockPhotoToolbar';

interface StockPhotosViewProps {
  selectedBranchId?: string;
  selectedBranchName: string;
  /** Las categorías del catálogo; las entrega la ruta para que los informes no dependan de productos. */
  categories: Array<{ id: string; name: string }>;
}

/** Inventario con fotos: cuántas unidades hay de cada producto, viendo cuál es; se exporta a PDF o Excel. */
export const StockPhotosView: React.FC<StockPhotosViewProps> = ({ selectedBranchId, selectedBranchName, categories }) => {
  const fmt = useFormatters();
  const tenantName = useTenant()?.name ?? '';
  const state = useStockPhotoFilters(selectedBranchId);
  const [view, setView] = useState<StockPhotoViewOptions>({ mode: 'grouped', perPage: 4, showPrice: false });
  const query = useStockPhotos({ ...state.filters, page: state.page, limit: state.limit });
  const { running, progress, exportPdf, exportExcel } = useStockPhotoExport();

  const report = query.data;
  const cards = report ? buildStockCards(report.data, view.mode) : [];
  const exportDisabled = running !== null || !report || report.meta.total === 0;

  const exportContext = () => ({
    tenantName,
    printedOn: fmt.dateTime(new Date()),
    showPrice: view.showPrice,
    filtersText: filtersText({
      branchName: selectedBranchName,
      categoryNames: categories.filter((category) => state.categoryIds.includes(category.id)).map((category) => category.name),
      search: state.filters.search ?? '',
      stockFilter: state.stockFilter,
      lowStockMax: state.lowStockMax,
      photoFilter: state.photoFilter,
    }),
  });

  return (
    <>
      <PageHeader
        title="Inventario con fotos"
        description="Cuántas unidades hay de cada producto, con su foto."
        actions={
          <>
            {progress && <span role="status" className="text-xs text-muted-foreground">{progress}</span>}
            <Button variant="outline" disabled={exportDisabled} onClick={() => exportPdf(state.filters, fmt, { ...exportContext(), perPage: view.perPage, mode: view.mode })}>
              {running === 'pdf' ? <Loader2 className="animate-spin" /> : <FileText />}
              PDF
            </Button>
            <Button variant="outline" disabled={exportDisabled} onClick={() => exportExcel(state.filters, exportContext())}>
              {running === 'excel' ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />}
              Excel
            </Button>
          </>
        }
      />

      <Card className="p-5">
        <StockPhotoToolbar categories={categories} state={state} view={view} onViewChange={setView} />
        {report && (
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-secondary">{report.meta.total}</span> productos ·{' '}
            <span className="font-semibold text-secondary">{report.meta.totalVariants}</span> variantes ·{' '}
            <span className="font-semibold text-secondary">{report.meta.totalQuantity}</span> unidades
          </p>
        )}
      </Card>

      {query.isError ? (
        <Card className="items-center gap-3 p-10 text-center">
          <p className="text-sm text-destructive">{getErrorMessage(query.error, 'No se pudo cargar el inventario')}</p>
          <Button variant="outline" onClick={() => query.refetch()}>Reintentar</Button>
        </Card>
      ) : !report ? (
        <div className="flex justify-center py-20">
          <Loader2 className="size-8 animate-spin text-primary" aria-label="Cargando" />
        </div>
      ) : cards.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">No hay productos con esos filtros.</Card>
      ) : (
        <>
          <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
            {cards.map((card) => (
              <StockPhotoCard key={card.key} card={card} branches={report.meta.branches} showPrice={view.showPrice} />
            ))}
          </div>
          <PaginationControls meta={report.meta} onPageChange={state.setPage} onLimitChange={state.setLimit} />
        </>
      )}
    </>
  );
};
