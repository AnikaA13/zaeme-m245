import BarcodeFormat from '@zxing/library/esm/core/BarcodeFormat';
import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap';
import DecodeHintType from '@zxing/library/esm/core/DecodeHintType';
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer';
import EAN13Reader from '@zxing/library/esm/core/oned/EAN13Reader';
import NotFoundException from '@zxing/library/esm/core/NotFoundException';
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource';
import { validateScan, type Ean13 } from './ean';

export function createDecoder() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Kein Bildkontext verfügbar.');
  const reader = new EAN13Reader();
  let frame = 0;
  let luminance = new Uint8ClampedArray(0);
  return (video: HTMLVideoElement) => {
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight)
      return null;
    // Meist genügt der Zielstreifen. Regelmässig auch versetzte Barcodes suchen.
    const full = ++frame % 5 === 0;
    const sourceHeight = full
      ? video.videoHeight
      : Math.max(1, Math.round(video.videoHeight * 0.32));
    const top = Math.floor((video.videoHeight - sourceHeight) / 2);
    const scale = Math.min(1, (full ? 1280 : 1920) / video.videoWidth);
    const w = Math.max(1, Math.round(video.videoWidth * scale));
    const h = Math.max(1, Math.round(sourceHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.drawImage(video, 0, top, video.videoWidth, sourceHeight, 0, 0, w, h);
    const rgba = ctx.getImageData(0, 0, w, h).data;
    if (luminance.length !== w * h) luminance = new Uint8ClampedArray(w * h);
    for (let i = 0; i < luminance.length; i++) {
      const p = i * 4;
      luminance[i] = (rgba[p] + 2 * rgba[p + 1] + rgba[p + 2]) >>> 2;
    }
    const bitmap = new BinaryBitmap(
      new HybridBinarizer(new RGBLuminanceSource(luminance, w, h)),
    );
    try {
      const result = reader.decode(bitmap);
      return validateScan(
        BarcodeFormat[result.getBarcodeFormat()],
        result.getText(),
      );
    } catch (error) {
      if (error instanceof NotFoundException) return null;
      throw error;
    }
  };
}

/**
 * Sucht in einem Standbild. Ein Foto zeigt den Code in beliebiger Grösse und
 * Lage, deshalb mehrere Auflösungen sowie Hoch- und Querformat prüfen.
 */
export function decodeStill(
  image: CanvasImageSource,
  width: number,
  height: number,
): Ean13 | null {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Kein Bildkontext verfügbar.');
  const reader = new EAN13Reader();
  const hints = new Map<DecodeHintType, unknown>([
    [DecodeHintType.TRY_HARDER, true],
  ]);
  const tried = new Set<number>();
  for (const longest of [1600, 2600, 900]) {
    const scale = Math.min(1, longest / Math.max(width, height));
    if (tried.has(scale)) continue;
    tried.add(scale);
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    for (const turned of [false, true]) {
      canvas.width = turned ? h : w;
      canvas.height = turned ? w : h;
      if (turned) ctx.setTransform(0, 1, -1, 0, h, 0);
      else ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(image, 0, 0, w, h);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const luminance = new Uint8ClampedArray(canvas.width * canvas.height);
      for (let i = 0; i < luminance.length; i++) {
        const p = i * 4;
        luminance[i] = (rgba[p] + 2 * rgba[p + 1] + rgba[p + 2]) >>> 2;
      }
      try {
        const result = reader.decode(
          new BinaryBitmap(
            new HybridBinarizer(
              new RGBLuminanceSource(luminance, canvas.width, canvas.height),
            ),
          ),
          hints,
        );
        const scan = validateScan(
          BarcodeFormat[result.getBarcodeFormat()],
          result.getText(),
        );
        if (scan.kind === 'detected') return scan.barcode;
      } catch (error) {
        if (!(error instanceof NotFoundException)) throw error;
      }
    }
  }
  return null;
}
