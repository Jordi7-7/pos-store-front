const PRINT_FRAME_ID = 'report-print-frame';

const loaded = (image: HTMLImageElement): Promise<void> =>
  image.complete
    ? Promise.resolve()
    : new Promise((resolve) => {
        image.onload = () => resolve();
        image.onerror = () => resolve();
      });

/**
 * Imprime un documento con fotos: abre el diálogo cuando todas cargaron. La página se conserva hasta la siguiente
 * impresión, porque la ventana del sistema la sigue usando mientras no se cierre.
 */
export async function printHtmlWithImages(html: string): Promise<void> {
  document.getElementById(PRINT_FRAME_ID)?.remove();
  const iframe = document.createElement('iframe');
  iframe.id = PRINT_FRAME_ID;
  iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:0;height:0;border:none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    throw new Error('El navegador no permitió preparar la impresión.');
  }
  doc.open();
  doc.write(html);
  doc.close();

  await Promise.all(Array.from(doc.images, loaded));
  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
}
