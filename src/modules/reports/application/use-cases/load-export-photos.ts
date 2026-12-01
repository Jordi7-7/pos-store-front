import type { StockPhoto, StockPhotoProduct } from '../../domain/entities/stock-photo.entity';
import type { PhotoResizer, ResizedPhoto } from '../ports/photo-export';
import type { ReportsRepository } from '../ports/reports.repository';

const CONCURRENT_DOWNLOADS = 4;

export interface ExportPhotos {
  photos: Map<string, ResizedPhoto>;
  /** Cuántas fotos no se pudieron preparar; el informe se genera igual. */
  failed: number;
}

/**
 * Descarga y reduce las fotos de un informe: cada una una sola vez (varias tallas suelen compartirla) y pocas a la vez.
 * Si una falla se sigue con las demás.
 */
export class LoadExportPhotos {
  constructor(
    private readonly repository: Pick<ReportsRepository, 'productPhoto'>,
    private readonly resizer: PhotoResizer,
  ) {}

  async execute(products: StockPhotoProduct[], onProgress?: (done: number, total: number) => void): Promise<ExportPhotos> {
    const unique = new Map<string, StockPhoto>();
    for (const product of products) {
      for (const { photo } of product.variants) if (photo) unique.set(photo.id, photo);
    }

    const pending = [...unique.keys()];
    const total = pending.length;
    const photos = new Map<string, ResizedPhoto>();
    let done = 0;
    let failed = 0;
    onProgress?.(done, total);

    const worker = async () => {
      for (let id = pending.shift(); id !== undefined; id = pending.shift()) {
        try {
          photos.set(id, await this.resizer.resize(await this.repository.productPhoto(id)));
        } catch (error) {
          console.warn(`No se pudo preparar la foto ${id}`, error);
          failed += 1;
        }
        done += 1;
        onProgress?.(done, total);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENT_DOWNLOADS }, worker));

    return { photos, failed };
  }
}
