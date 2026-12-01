import type { PhotoResizer, ResizedPhoto } from '../../application/ports/photo-export';

/** Lado mayor de la foto en el archivo: se ve nítida a un cuarto de hoja sin cargar la original. */
const MAX_SIDE = 800;
const QUALITY = 0.82;

/** Reduce con el navegador y guarda como JPEG (las transparencias quedan sobre blanco). */
export class CanvasPhotoResizer implements PhotoResizer {
  async resize(photo: Blob): Promise<ResizedPhoto> {
    // `from-image` respeta la rotación que anota la cámara
    const image = await createImageBitmap(photo, { imageOrientation: 'from-image' });
    try {
      const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('El navegador no permite procesar imágenes.');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return { dataUrl: canvas.toDataURL('image/jpeg', QUALITY), width: canvas.width, height: canvas.height };
    } finally {
      image.close();
    }
  }
}
