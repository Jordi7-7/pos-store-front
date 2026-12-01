import type { PhotoSheet, PhotoSheetWriter } from '../../application/ports/photo-export';

const PHOTO_BOX = 140; // píxeles
const ROW_HEIGHT = 112; // puntos (≈ 149 px)
const PHOTO_COLUMN_WIDTH = 22; // caracteres (≈ 159 px)
const FORMATS = { quantity: '#,##0.##', money: '#,##0.00' } as const;
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Excel con las fotos dentro. La librería pesa: se descarga solo al exportar. */
export class ExcelJsPhotoSheetWriter implements PhotoSheetWriter {
  async write(sheet: PhotoSheet): Promise<Blob> {
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    const headerRow = sheet.titleLines.length + 2;
    const worksheet = workbook.addWorksheet(sheet.sheetName, { views: [{ state: 'frozen', ySplit: headerRow }] });

    worksheet.columns = [{ width: PHOTO_COLUMN_WIDTH }, ...sheet.columns.map((column) => ({ width: column.width }))];
    sheet.titleLines.forEach((line, index) => {
      const cell = worksheet.getCell(index + 1, 1);
      cell.value = line;
      if (index === 0) cell.font = { bold: true, size: 14 };
    });

    const header = worksheet.getRow(headerRow);
    header.values = [sheet.photoHeader, ...sheet.columns.map((column) => column.header)];
    header.font = { bold: true };
    header.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEF' } };
      cell.border = { bottom: { style: 'thin' } };
    });

    // Una foto compartida por varias filas se guarda una sola vez en el archivo
    const imageIds = new Map<string, number>();
    sheet.rows.forEach((row, index) => {
      const rowNumber = headerRow + 1 + index;
      const excelRow = worksheet.getRow(rowNumber);
      excelRow.values = [row.photo ? '' : sheet.missingPhotoText, ...row.values];
      excelRow.height = ROW_HEIGHT;
      excelRow.alignment = { vertical: 'middle', wrapText: true };
      sheet.columns.forEach((column, columnIndex) => {
        if (column.format) excelRow.getCell(columnIndex + 2).numFmt = FORMATS[column.format];
      });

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

    const lastRow = headerRow + sheet.rows.length;
    if (sheet.rows.length > 0) {
      worksheet.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: lastRow, column: sheet.columns.length + 1 } };
      // Fila en blanco antes de los totales para que no entren en el filtro ni al ordenar
      const totals = worksheet.getRow(lastRow + 2);
      totals.font = { bold: true };
      totals.getCell(1).value = 'Total';
      sheet.columns.forEach((column, columnIndex) => {
        if (!column.total) return;
        const cell = totals.getCell(columnIndex + 2);
        const letter = cell.address.replace(/\d+$/, '');
        const result = sheet.rows.reduce((sum, row) => sum + Math.round(Number(row.values[columnIndex]) * 100), 0) / 100;
        cell.value = { formula: `SUBTOTAL(109,${letter}${headerRow + 1}:${letter}${lastRow})`, result };
        if (column.format) cell.numFmt = FORMATS[column.format];
      });
    }

    return new Blob([await workbook.xlsx.writeBuffer()], { type: MIME });
  }
}
