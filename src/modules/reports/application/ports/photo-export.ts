/** Una foto ya reducida, lista para meter en un archivo. */
export interface ResizedPhoto {
  /** `data:image/jpeg;base64,…` */
  dataUrl: string;
  width: number;
  height: number;
}

/** Reduce una foto para que el PDF o el Excel no pesen lo que pesan las originales. */
export interface PhotoResizer {
  resize(photo: Blob): Promise<ResizedPhoto>;
}

export interface PhotoSheetColumn {
  header: string;
  /** Ancho en caracteres. */
  width: number;
  format?: 'quantity' | 'money';
  /** Lleva la suma al final (sigue a los filtros de Excel). */
  total?: boolean;
}

/** Hoja de cálculo con una foto en la primera columna de cada fila. */
export interface PhotoSheet {
  sheetName: string;
  titleLines: string[];
  photoHeader: string;
  missingPhotoText: string;
  columns: PhotoSheetColumn[];
  rows: Array<{ photo: ResizedPhoto | null; photoKey: string | null; values: Array<string | number> }>;
}

export interface PhotoSheetWriter {
  write(sheet: PhotoSheet): Promise<Blob>;
}
