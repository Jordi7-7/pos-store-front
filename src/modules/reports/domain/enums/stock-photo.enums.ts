/** Filtro por existencias del inventario con fotos (los mismos valores que el servidor). */
export const StockPhotoFilter = {
  ALL: 'ALL',
  AVAILABLE: 'AVAILABLE',
  OUT: 'OUT',
  LOW: 'LOW',
} as const;
export type StockPhotoFilter = (typeof StockPhotoFilter)[keyof typeof StockPhotoFilter];

/** Filtro por foto (los mismos valores que el servidor). */
export const PhotoPresenceFilter = {
  ALL: 'ALL',
  WITH: 'WITH',
  WITHOUT: 'WITHOUT',
} as const;
export type PhotoPresenceFilter = (typeof PhotoPresenceFilter)[keyof typeof PhotoPresenceFilter];

/** Cómo se arman las tarjetas: juntas (una por producto y foto) o separadas (una por variante). */
export type StockCardMode = 'grouped' | 'separate';

/** Tarjetas por hoja del PDF. */
export type PhotosPerPage = 4 | 9;
