import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import type { PhotoSheet } from '../../application/ports/photo-export';
import { ExcelJsPhotoSheetWriter } from './exceljs-photo-sheet.writer';

// JPEG mínimo: basta con que el archivo lo guarde tal cual
const photo = { dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==', width: 800, height: 400 };
const sheet: PhotoSheet = {
  sheetName: 'Inventario',
  titleLines: ['Mi tienda', 'Inventario con fotos'],
  photoHeader: 'Foto',
  missingPhotoText: 'Sin foto',
  columns: [{ header: 'SKU', width: 20 }, { header: 'Cantidad', width: 12, format: 'quantity', total: true }],
  rows: [
    { photo, photoKey: 'a', values: ['=1+1', 0.1] },
    { photo, photoKey: 'a', values: ['B', 0.2] },
    { photo: null, photoKey: null, values: ['C', 3] },
  ],
};

describe('ExcelJsPhotoSheetWriter', () => {
  const read = async () => {
    const blob = await new ExcelJsPhotoSheetWriter().write(sheet);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await blob.arrayBuffer());
    const [worksheet] = workbook.worksheets;
    if (!worksheet) throw new Error('El archivo no tiene hojas');
    return { workbook, worksheet };
  };

  it('pone la foto en su fila, sin deformarla, y guarda una sola copia de la repetida', async () => {
    const { workbook, worksheet } = await read();
    const images = worksheet.getImages();

    expect(images.map((image) => Math.floor(image.range.tl.row) + 1)).toEqual([5, 6]);
    expect(new Set(images.map((image) => image.imageId)).size).toBe(1);
    expect((workbook.model as unknown as { media: unknown[] }).media).toHaveLength(1);
    expect(worksheet.getCell('A7').value).toBe('Sin foto');
  });

  it('las cantidades son números, el total sigue a los filtros y un texto con «=» no se vuelve fórmula', async () => {
    const { worksheet } = await read();

    expect(worksheet.getCell('B5').value).toBe('=1+1');
    expect(worksheet.getCell('C5').value).toBe(0.1);
    expect(worksheet.getCell('C9').value).toMatchObject({ formula: 'SUBTOTAL(109,C5:C7)', result: 3.3 });
    expect(worksheet.autoFilter).toBe('A4:C7');
  });
});
