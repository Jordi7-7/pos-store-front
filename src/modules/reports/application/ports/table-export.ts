export type TableCell = string | number | Date;

export interface TableColumn {
  header: string;
  /** Ancho en caracteres. */
  width: number;
  /** Sin formato, un número se ve tal cual (5, 2.5, -1). */
  format?: 'money' | 'date';
  /** Lleva la suma al final (sigue a los filtros de Excel). */
  total?: boolean;
}

/** Una hoja de cálculo con una cabecera, sus filas y los totales. */
export interface TableSheet {
  name: string;
  titleLines: string[];
  columns: TableColumn[];
  rows: TableCell[][];
}

export interface TableWorkbookWriter {
  write(sheets: TableSheet[]): Promise<Blob>;
}
