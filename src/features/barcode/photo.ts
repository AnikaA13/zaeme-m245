import type { Ean13 } from './ean';
import { nativeDetector } from './native';

export type PhotoOutcome = {
  barcode: Ean13 | null;
  /** Für die technischen Angaben: Bildgrösse und Erkennungsweg. */
  note: string;
};

/** Liest einen EAN-13 aus einem Foto der Handykamera. */
export async function readPhoto(file: Blob): Promise<PhotoOutcome> {
  const image = await createImageBitmap(file);
  const size = image.width + ' × ' + image.height;
  try {
    const native = await nativeDetector();
    if (native) {
      try {
        const barcode = await native(image);
        if (barcode) return { barcode, note: size + ' · Browser-Erkennung' };
      } catch {
        /* ZXing prüft dasselbe Bild. */
      }
    }
    const { decodeStill } = await import('./decoder');
    const barcode = decodeStill(image, image.width, image.height);
    return {
      barcode,
      note: size + (barcode ? ' · ZXing' : ' · nichts erkannt'),
    };
  } finally {
    image.close();
  }
}
