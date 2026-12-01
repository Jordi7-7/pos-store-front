import type { Row, Worksheet } from 'exceljs';
import type { TableCell, TableColumn } from '../../application/ports/table-export';

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const FORMATS: Record<NonNullable<TableColumn['format']>, string> = { money: '#,##0.00', date: 'dd/mm/yyyy' };

/** Líneas de encabezado (la primera en grande). Devuelve la fila donde va la cabecera de la tabla. */
export function writeTitle(worksheet: Worksheet, lines: string[]): number {
  lines.forEach((line, index) => {
    const cell = worksheet.getCell(index + 1, 1);
    cell.value = line;
    if (index === 0) cell.font = { bold: true, size: 14 };
  });
  return lines.length + 2;
}

export function writeHeader(row: Row, headers: string[]): void {
  row.values = headers;
  row.font = { bold: true };
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEF' } };
    cell.border = { bottom: { style: 'thin' } };
  });
}

/** Aplica el formato de cada columna; `offset` son las columnas que van antes (p. ej. la de la foto). */
export function formatCells(row: Row, columns: TableColumn[], offset = 0): void {
  columns.forEach((column, index) => {
    if (column.format) row.getCell(index + 1 + offset).numFmt = FORMATS[column.format];
  });
}

interface TableRange {
  headerRow: number;
  columns: TableColumn[];
  rows: TableCell[][];
  offset?: number;
}

/** Filtro en la cabecera y, tras una fila en blanco (para que no entre al filtrar u ordenar), las sumas. */
export function writeFilterAndTotals(worksheet: Worksheet, { headerRow, columns, rows, offset = 0 }: TableRange): void {
  if (rows.length === 0) return;
  const lastRow = headerRow + rows.length;
  worksheet.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: lastRow, column: columns.length + offset } };
  if (!columns.some((column) => column.total)) return;

  const totals = worksheet.getRow(lastRow + 2);
  totals.font = { bold: true };
  totals.getCell(1).value = 'Total';
  columns.forEach((column, index) => {
    if (!column.total) return;
    const cell = totals.getCell(index + 1 + offset);
    const letter = cell.address.replace(/\d+$/, '');
    const result = rows.reduce((sum, row) => sum + Math.round(Number(row[index]) * 100), 0) / 100;
    cell.value = { formula: `SUBTOTAL(109,${letter}${headerRow + 1}:${letter}${lastRow})`, result };
  });
  formatCells(totals, columns.map((column) => (column.total ? column : { ...column, format: undefined })), offset);
}
