import { toast } from 'sonner';
import { downloadBlob } from '@/shared/presentation/export/download-blob';
import type { TableSheet } from '../../application/ports/table-export';
import { tableWorkbookWriter } from '../../infrastructure/dependencies';

/** Genera y descarga el Excel de un informe. */
export function useExcelExport() {
  return async (fileName: string, sheets: TableSheet[]) => {
    try {
      downloadBlob(fileName, await tableWorkbookWriter.write(sheets));
      toast.success('Archivo Excel descargado');
    } catch (error) {
      console.error('Error exportando Excel:', error);
      toast.error('No se pudo generar el archivo de Excel');
    }
  };
}
