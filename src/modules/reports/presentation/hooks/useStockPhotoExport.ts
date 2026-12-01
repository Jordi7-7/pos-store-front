import { useState } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { downloadBlob } from '@/shared/presentation/export/download-blob';
import { printHtmlWithImages } from '@/shared/presentation/export/print-html-with-images';
import { getErrorMessage } from '@/shared/presentation/formatting/error-messages';
import type { Formatters } from '@/shared/presentation/formatting/formatters';
import type { StockPhotosQuery } from '../../application/ports/reports.repository';
import type { ExportPhotos } from '../../application/use-cases/load-export-photos';
import type { StockPhotoPage } from '../../domain/entities/stock-photo.entity';
import { loadExportPhotos, photoSheetWriter, reportsRepository } from '../../infrastructure/dependencies';
import { stockPhotosPrintHtml, stockPhotosSheet, type StockPhotosPrintOptions } from '../view-models/stock-photos.export';

export type StockPhotoExportKind = 'pdf' | 'excel';

const failedPhotosText = (kind: StockPhotoExportKind, failed: number): string => {
  const subject = failed === 1 ? '1 foto no se pudo' : `${failed} fotos no se pudieron`;
  return kind === 'pdf'
    ? `${subject} reducir; en el PDF va la original. Revísalo antes de guardar.`
    : `${subject} descargar; en el Excel sale «Sin foto».`;
};

/** Genera el PDF o el Excel con TODO lo filtrado (no solo la página que se ve). */
export function useStockPhotoExport() {
  const [running, setRunning] = useState<StockPhotoExportKind | null>(null);
  const [progress, setProgress] = useState('');

  const run = async (
    kind: StockPhotoExportKind,
    filters: StockPhotosQuery,
    build: (report: StockPhotoPage, photos: ExportPhotos) => Promise<void>,
  ) => {
    setRunning(kind);
    setProgress('Reuniendo productos…');
    try {
      const report = await reportsRepository.stockPhotos(filters);
      if (report.data.length === 0) {
        toast.warning('No hay productos con esos filtros');
        return;
      }
      const photos = await loadExportPhotos.execute(report.data, (done, total) => setProgress(`Preparando fotos ${done} de ${total}…`));
      setProgress('Armando el archivo…');
      await build(report, photos);
      if (photos.failed > 0) toast.warning(failedPhotosText(kind, photos.failed));
    } catch (error) {
      console.error('Error exportando el inventario con fotos:', error);
      toast.error(getErrorMessage(error, 'No se pudo generar el archivo'));
    } finally {
      setRunning(null);
      setProgress('');
    }
  };

  const exportPdf = (filters: StockPhotosQuery, fmt: Formatters, options: StockPhotosPrintOptions) =>
    run('pdf', filters, (report, { photos }) =>
      // Si una foto no se pudo reducir, se imprime desde su dirección pública
      printHtmlWithImages(stockPhotosPrintHtml(report, (id, url) => photos.get(id)?.dataUrl ?? url, fmt, options)),
    );

  const exportExcel = (filters: StockPhotosQuery, options: Parameters<typeof stockPhotosSheet>[2]) =>
    run('excel', filters, async (report, { photos }) => {
      const file = await photoSheetWriter.write(stockPhotosSheet(report, photos, options));
      downloadBlob(`inventario_con_fotos_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`, file);
      toast.success('Archivo Excel descargado');
    });

  return { running, progress, exportPdf, exportExcel };
}
