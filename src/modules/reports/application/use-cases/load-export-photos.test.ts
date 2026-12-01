import { describe, expect, it, vi } from 'vitest';
import type { StockPhotoProduct } from '../../domain/entities/stock-photo.entity';
import { LoadExportPhotos } from './load-export-photos';

const products = (photoIds: Array<string | null>): StockPhotoProduct[] => [
  {
    productId: 'p',
    name: 'Polo',
    baseSku: null,
    categoryName: null,
    variants: photoIds.map((id, index) => ({
      variantId: `v${index}`,
      sku: `v${index}`,
      attributes: [],
      quantity: 1,
      salePrice: 1,
      branches: [],
      photo: id ? { id, url: `${id}.jpg` } : null,
    })),
  },
];
const resizer = { resize: async () => ({ dataUrl: 'data:image/jpeg;base64,AA==', width: 10, height: 10 }) };

describe('LoadExportPhotos', () => {
  it('descarga cada foto una sola vez y avisa del avance', async () => {
    const productPhoto = vi.fn(async () => new Blob());
    const progress = vi.fn();
    const result = await new LoadExportPhotos({ productPhoto }, resizer).execute(products(['a', 'a', null, 'b']), progress);

    expect(productPhoto).toHaveBeenCalledTimes(2);
    expect([...result.photos.keys()].sort()).toEqual(['a', 'b']);
    expect(result.failed).toBe(0);
    expect(progress.mock.calls.at(-1)).toEqual([2, 2]);
  });

  it('no baja más de cuatro a la vez', async () => {
    let running = 0;
    let peak = 0;
    const productPhoto = async () => {
      running += 1;
      peak = Math.max(peak, running);
      await Promise.resolve();
      running -= 1;
      return new Blob();
    };
    const result = await new LoadExportPhotos({ productPhoto }, resizer).execute(products(Array.from({ length: 11 }, (_, index) => `f${index}`)));

    expect(result.photos.size).toBe(11);
    expect(peak).toBe(4);
  });

  it('si una foto falla sigue con las demás y la cuenta', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const productPhoto = async (id: string) => {
      if (id === 'rota') throw new Error('404');
      return new Blob();
    };
    const result = await new LoadExportPhotos({ productPhoto }, resizer).execute(products(['rota', 'buena']));

    expect([...result.photos.keys()]).toEqual(['buena']);
    expect(result.failed).toBe(1);
  });
});
