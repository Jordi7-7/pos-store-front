import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import type { TableSheet } from '../../application/ports/table-export';
import { ExcelJsTableWorkbookWriter } from './exceljs-table-workbook.writer';

const sheet: TableSheet = {
  name: 'Ventas',
  titleLines: ['Mi tienda', 'Costo de ventas'],
  columns: [
    { header: 'Cliente', width: 30 },
    { header: 'Fecha', width: 12, format: 'date' },
    { header: 'Pzas', width: 8, total: true },
    { header: 'Venta', width: 12, format: 'money', total: true },
  ],
  rows: [
    ['=HYPERLINK("x")', new Date(Date.UTC(2026, 10, 30)), 2, 0.1],
    ['Ana; "la de azul"', new Date(Date.UTC(2026, 11, 1)), 2.5, 0.2],
  ],
};

describe('ExcelJsTableWorkbookWriter', () => {
  const read = async (sheets: TableSheet[]) => {
    const blob = await new ExcelJsTableWorkbookWriter().write(sheets);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await blob.arrayBuffer());
    return workbook;
  };

  it('cada dato queda en su celda, con números y fechas de verdad y sin crear fórmulas desde los textos', async () => {
    const worksheet = (await read([sheet])).getWorksheet('Ventas');

    expect(worksheet?.getRow(4).values).toEqual([undefined, 'Cliente', 'Fecha', 'Pzas', 'Venta']);
    expect(worksheet?.getCell('A5').value).toBe('=HYPERLINK("x")');
    expect(worksheet?.getCell('A6').value).toBe('Ana; "la de azul"');
    expect(worksheet?.getCell('B5').value).toEqual(new Date(Date.UTC(2026, 10, 30)));
    expect(worksheet?.getCell('B5').numFmt).toBe('dd/mm/yyyy');
    expect(worksheet?.getCell('C6').value).toBe(2.5);
    expect(worksheet?.getCell('D5').numFmt).toBe('#,##0.00');
  });

  it('las cantidades no llevan formato: un entero no se ve como «2.»', async () => {
    const worksheet = (await read([sheet])).getWorksheet('Ventas');
    expect(worksheet?.getCell('C5').numFmt).toBeUndefined();
    expect(worksheet?.getCell('C8').numFmt).toBeUndefined();
  });

  it('suma al céntimo las columnas con total y deja filtrar sin incluir esa fila', async () => {
    const worksheet = (await read([sheet])).getWorksheet('Ventas');

    expect(worksheet?.getCell('A8').value).toBe('Total');
    expect(worksheet?.getCell('C8').value).toMatchObject({ formula: 'SUBTOTAL(109,C5:C6)', result: 4.5 });
    expect(worksheet?.getCell('D8').value).toMatchObject({ formula: 'SUBTOTAL(109,D5:D6)', result: 0.3 });
    expect(worksheet?.autoFilter).toBe('A4:D6');
  });

  it('admite varias hojas', async () => {
    const workbook = await read([sheet, { ...sheet, name: 'Detalle' }]);
    expect(workbook.worksheets.map((worksheet) => worksheet.name)).toEqual(['Ventas', 'Detalle']);
  });
});
