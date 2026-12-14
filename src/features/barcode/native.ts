import { validateScan, type Ean13 } from './ean';

type Source = HTMLVideoElement | ImageBitmap;
type Detector = {
  detect(source: Source): Promise<{ rawValue: string; format: string }[]>;
};
type DetectorClass = {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats(): Promise<string[]>;
};

/** Barcode-Erkennung des Browsers, sofern er EAN-13 unterstützt. */
export async function nativeDetector() {
  const Available = (globalThis as { BarcodeDetector?: DetectorClass })
    .BarcodeDetector;
  if (!Available) return null;
  try {
    const formats = (await Available.getSupportedFormats()).filter(
      (format) => format === 'ean_13' || format === 'upc_a',
    );
    if (!formats.includes('ean_13')) return null;
    const detector = new Available({ formats });
    return async (source: Source): Promise<Ean13 | null> => {
      for (const found of await detector.detect(source)) {
        const result = validateScan(
          'EAN_13',
          found.format === 'upc_a'
            ? found.rawValue.padStart(13, '0')
            : found.rawValue,
        );
        if (result.kind === 'detected') return result.barcode;
      }
      return null;
    };
  } catch {
    return null;
  }
}
