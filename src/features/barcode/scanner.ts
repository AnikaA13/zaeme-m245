import type { ScanResult } from './ean';
import { nativeDetector } from './native';
import type { createDecoder } from './decoder';

type CameraError =
  | 'activation-required'
  | 'permission-denied'
  | 'no-camera'
  | 'unavailable'
  | 'unsupported'
  | 'decode-failure';
export type ScannerOutcome = ScanResult | { kind: 'stopped' | CameraError };
export type ScannerState =
  ScannerOutcome['kind'] | 'idle' | 'requesting' | 'active' | 'unreadable';

export type CameraChoice = { id: string; label: string };
/** Messwerte für die Scan-Diagnose. Jede Meldung ergänzt die vorherigen. */
export type ScanInfo = {
  camera?: string;
  cameraId?: string;
  cameras?: CameraChoice[];
  resolution?: string;
  autofocus?: boolean;
  engine?: string;
  frames?: number;
  seconds?: number;
  error?: string;
  torch?: (on: boolean) => Promise<void>;
};
export type ScannerOptions = {
  deviceId?: string;
  onInfo?: (info: ScanInfo) => void;
};
const rearCamera = /back|rear|rück|environment/i;

let occupied = false;
function cameraError(error: unknown): CameraError {
  switch ((error as { name?: string } | null)?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'permission-denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'no-camera';
    default:
      return 'unavailable';
  }
}

/** Im Klick-Handler starten. Der Aufrufer beendet den Versuch mit seinem Signal. */
export function startScanner(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onState: (state: ScannerState) => void,
  { deviceId, onInfo }: ScannerOptions = {},
): Promise<ScannerOutcome> {
  const info = (next: ScanInfo) => {
    if (!signal.aborted) onInfo?.(next);
  };
  function immediate(kind: CameraError | 'stopped'): Promise<ScannerOutcome> {
    onState(kind);
    return Promise.resolve({ kind });
  }
  if (signal.aborted || document.hidden) return immediate('stopped');
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    return immediate('unsupported');
  if (occupied) return immediate('unavailable');
  if (navigator.userActivation?.isActive === false)
    return immediate('activation-required');
  occupied = true;

  return new Promise((resolve) => {
    let done = false;
    let requesting = true;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    const listeners = new AbortController();

    function finish(outcome: ScannerOutcome) {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      listeners.abort();
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        video.srcObject = null;
      }
      // Eine offene Systemabfrage kann nicht abgebrochen werden.
      if (!requesting) occupied = false;
      resolve(outcome);
      onState(outcome.kind);
    }
    const stop = () => finish({ kind: 'stopped' });
    const options = { signal: listeners.signal };
    signal.addEventListener('abort', stop, options);
    window.addEventListener('pagehide', stop, options);
    window.addEventListener('popstate', stop, options);
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) stop();
      },
      options,
    );
    document.addEventListener('freeze', stop, options);

    async function run() {
      try {
        onState('requesting');
        if (done) {
          requesting = false;
          occupied = false;
          return;
        }
        const request = (source: MediaTrackConstraints) =>
          navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { ...source, width: { ideal: 1920 } },
          });
        const rear = { facingMode: { ideal: 'environment' } };
        let granted: MediaStream;
        try {
          granted = await request(
            deviceId ? { deviceId: { exact: deviceId } } : rear,
          );
        } catch (error) {
          // Eine gemerkte Kamera kann fehlen. Dann gilt wieder die Rückkamera.
          const name = (error as { name?: string } | null)?.name;
          if (
            !deviceId ||
            done ||
            (name !== 'OverconstrainedError' && name !== 'NotFoundError')
          )
            throw error;
          info({ error: 'Gewählte Kamera nicht verfügbar' });
          granted = await request(rear);
        }
        requesting = false;
        if (done) {
          granted.getTracks().forEach((track) => track.stop());
          occupied = false;
          return;
        }
        stream = granted;
        const tracks = stream.getVideoTracks();
        if (!tracks.length) {
          finish({ kind: 'no-camera' });
          return;
        }
        for (const track of tracks)
          track.addEventListener(
            'ended',
            () => finish({ kind: 'unavailable' }),
            options,
          );
        if (tracks.every((track) => track.readyState === 'ended')) {
          finish({ kind: 'unavailable' });
          return;
        }
        const camera = tracks[0];
        const caps = camera.getCapabilities?.() as
          (MediaTrackCapabilities & { focusMode?: string[] }) | undefined;
        const settings = camera.getSettings?.() ?? {};
        info({
          camera: camera.label || 'Ohne Bezeichnung',
          cameraId: settings.deviceId,
          resolution:
            settings.width && settings.height
              ? settings.width + ' × ' + settings.height
              : undefined,
          autofocus: caps?.focusMode
            ? caps.focusMode.includes('continuous')
            : undefined,
          torch:
            caps && 'torch' in caps && caps.torch
              ? (on) =>
                  camera.applyConstraints({
                    advanced: [{ torch: on } as MediaTrackConstraintSet],
                  })
              : undefined,
        });
        void navigator.mediaDevices
          .enumerateDevices?.()
          .then((devices) => {
            const all = devices.filter(
              (device) => device.kind === 'videoinput' && device.deviceId,
            );
            const back = all.filter((device) => rearCamera.test(device.label));
            if (!done)
              info({
                cameras: (back.length ? back : all).map((device, index) => ({
                  id: device.deviceId,
                  label: device.label || 'Kamera ' + (index + 1),
                })),
              });
          })
          .catch(() => {});
        if (caps?.focusMode?.includes('continuous')) {
          void camera
            .applyConstraints({
              advanced: [
                { focusMode: 'continuous' } as MediaTrackConstraintSet,
              ],
            })
            .catch(() => {});
        }
        video.playsInline = true;
        video.muted = true;
        video.srcObject = stream;
        await video.play();
      } catch (error) {
        // Nur der noch wartende Versuch besitzt die Sperre nach Abbruch.
        if (done && requesting) occupied = false;
        requesting = false;
        finish({ kind: cameraError(error) });
        return;
      }
      if (done) return;
      let decode: ReturnType<typeof createDecoder>;
      try {
        const module = await import('./decoder');
        if (done) return;
        decode = module.createDecoder();
      } catch {
        finish({ kind: 'decode-failure' });
        return;
      }
      let native = await nativeDetector();
      if (done) return;
      const engine = () =>
        info({ engine: native ? 'Browser-Erkennung und ZXing' : 'ZXing' });
      engine();
      onState('active');
      const started = performance.now();
      const seconds = () =>
        Math.round((performance.now() - started) / 100) / 10;
      let hinted = false;
      let frames = 0;
      function hit(result: ScanResult) {
        info({ frames, seconds: seconds() });
        finish(result);
      }
      async function tick() {
        if (done) return;
        frames++;
        if (native && video.readyState >= 2) {
          try {
            const barcode = await native(video);
            if (barcode) {
              hit({ kind: 'detected', barcode });
              return;
            }
          } catch {
            // Manche Geräte melden die Erkennung an, ohne sie auszuführen.
            native = null;
            info({ error: 'Browser-Erkennung ausgefallen' });
            engine();
          }
          if (done) return;
        }
        try {
          const result = decode(video);
          if (result) {
            hit(result);
            return;
          }
        } catch {
          info({ frames, seconds: seconds(), error: 'ZXing-Fehler' });
          finish({ kind: 'decode-failure' });
          return;
        }
        if (frames % 10 === 0) info({ frames, seconds: seconds() });
        if (!hinted && performance.now() - started >= 3000) {
          hinted = true;
          onState('unreadable');
        }
        if (!done) timer = window.setTimeout(() => void tick(), 100);
      }
      void tick();
    }
    void run();
  });
}
