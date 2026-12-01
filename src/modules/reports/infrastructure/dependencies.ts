import { LoadExportPhotos } from '../application/use-cases/load-export-photos';
import { ExcelJsPhotoSheetWriter } from './files/exceljs-photo-sheet.writer';
import { CanvasPhotoResizer } from './files/canvas-photo-resizer';
import { ReportsHttpRepository } from './repositories/reports.http-repository';

/** Raíz de composición del módulo. */
export const reportsRepository = new ReportsHttpRepository();
export const loadExportPhotos = new LoadExportPhotos(reportsRepository, new CanvasPhotoResizer());
export const photoSheetWriter = new ExcelJsPhotoSheetWriter();
