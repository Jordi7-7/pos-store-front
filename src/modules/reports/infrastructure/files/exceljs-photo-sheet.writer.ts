import type { PhotoSheet, PhotoSheetWriter } from '../../application/ports/photo-export';
import { formatCells, writeFilterAndTotals, writeHeader, writeTitle, XLSX_MIME } from './excel-sheet-parts';

const PHOTO_BOX = 140; // píxeles
const ROW_HEIGHT = 112; // puntos (≈ 149 px)
const PHOTO_COLUMN_WIDTH = 22; // caracteres (≈ 159 px)

/** Excel con las fotos dentro. La librería pesa: se descarga solo al exportar. */
export class ExcelJsPhotoSheetWriter implements PhotoSheetWriter {
  async write(sheet: PhotoSheet): Promise<Blob> {
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    const headerRow = sheet.titleLines.length + 2;
    const worksheet = workbook.addWorksheet(sheet.sheetName, { views: [{ state: 'frozen', ySplit: headerRow }] });

    worksheet.columns = [{ width: PHOTO_COLUMN_WIDTH }, ...sheet.columns.map((column) => ({ width: column.width }))];
    writeTitle(worksheet, sheet.titleLines);
    writeHeader(worksheet.getRow(headerRow), [sheet.photoHeader, ...sheet.columns.map((column) => column.header)]);

    // Una foto compartida por varias filas se guarda una sola vez en el archivo
    const imageIds = new Map<string, number>();
    sheet.rows.forEach((row, index) => {
      const rowNumber = headerRow + 1 + index;
      const excelRow = worksheet.getRow(rowNumber);
      excelRow.values = [row.photo ? '' : sheet.missingPhotoText, ...row.values];
      excelRow.height = ROW_HEIGHT;
      excelRow.alignment = { vertical: 'middle', wrapText: true };
      formatCells(excelRow, sheet.columns, 1);

      if (!row.photo || !row.photoKey) return;
      let imageId = imageIds.get(row.photoKey);
      if (imageId === undefined) {
        imageId = workbook.addImage({ base64: row.photo.dataUrl, extension: 'jpeg' });
        imageIds.set(row.photoKey, imageId);
      }
      const scale = PHOTO_BOX / Math.max(row.photo.width, row.photo.height);
      worksheet.addImage(imageId, {
        tl: { col: 0.05, row: rowNumber - 1 + 0.03 },
        ext: { width: Math.round(row.photo.width * scale), height: Math.round(row.photo.height * scale) },
        editAs: 'oneCell',
      });
    });

    writeFilterAndTotals(worksheet, { headerRow, columns: sheet.columns, rows: sheet.rows.map((row) => row.values), offset: 1 });

    return new Blob([await workbook.xlsx.writeBuffer()], { type: XLSX_MIME });
  }
}
