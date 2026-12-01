import type { TableSheet, TableWorkbookWriter } from '../../application/ports/table-export';
import { formatCells, writeFilterAndTotals, writeHeader, writeTitle, XLSX_MIME } from './excel-sheet-parts';

/** Excel de tablas: una celda por dato, con números y fechas de verdad. La librería se descarga solo al exportar. */
export class ExcelJsTableWorkbookWriter implements TableWorkbookWriter {
  async write(sheets: TableSheet[]): Promise<Blob> {
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();

    for (const sheet of sheets) {
      const headerRow = sheet.titleLines.length + 2;
      const worksheet = workbook.addWorksheet(sheet.name, { views: [{ state: 'frozen', ySplit: headerRow }] });
      worksheet.columns = sheet.columns.map((column) => ({ width: column.width }));
      writeTitle(worksheet, sheet.titleLines);
      writeHeader(
        worksheet.getRow(headerRow),
        sheet.columns.map((column) => column.header),
      );
      sheet.rows.forEach((values, index) => {
        const row = worksheet.getRow(headerRow + 1 + index);
        row.values = values;
        formatCells(row, sheet.columns);
      });
      writeFilterAndTotals(worksheet, { headerRow, columns: sheet.columns, rows: sheet.rows });
    }

    return new Blob([await workbook.xlsx.writeBuffer()], { type: XLSX_MIME });
  }
}
