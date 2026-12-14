import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useCapture } from '../../components/navigation/Navigation';
import { Glyph } from '../../components/ui/Glyph';
import { activeScope } from '../auth/session';
import { lookupProduct, type LookupResult } from '../barcode/lookup';
import {
  startScanner,
  type ScanInfo,
  type ScannerState,
} from '../barcode/scanner';
import { isEan13, type Ean13 } from '../barcode/ean';
import type { CaptureInput } from '../inventory/domain';
import { ProductForm } from './ProductForm';
import { ProductSource } from './ProductSource';

const guidance: Record<ScannerState, string> = {
  idle: 'Halte die Verpackung bereit. Beim Start fragt dein Browser nach dem Kamerazugriff.',
  requesting: 'Kamerazugriff wird angefragt …',
  active: 'Halte den Barcode mit senkrechten Strichen in den Rahmen.',
  unreadable:
    'Noch nichts erkannt. Halte das Handy etwa eine Handbreit von der Verpackung entfernt und vermeide Spiegelungen.',
  stopped: 'Die Kamera ist ausgeschaltet.',
  'activation-required': 'Tippe auf «Kamera starten», um die Kamera zu öffnen.',
  'permission-denied':
    'Die Kamera ist gesperrt. Erfasse das Lebensmittel manuell oder erlaube den Kamerazugriff in den Website-Einstellungen.',
  'no-camera': 'Auf diesem Gerät wurde keine Kamera gefunden.',
  unavailable: 'Die Kamera ist gerade nicht verfügbar.',
  unsupported:
    'Die Kamera ist auf dieser Seite nicht verfügbar. Öffne zäme über eine sichere Verbindung oder erfasse das Lebensmittel manuell.',
  'decode-failure':
    'Der Scanner konnte das Bild nicht lesen. Versuche es erneut oder erfasse das Lebensmittel manuell.',
  invalid:
    'Der gelesene Code ist kein gültiger EAN-13. Versuche es erneut oder erfasse das Lebensmittel manuell.',
  detected: 'Barcode erkannt. Produktinformationen werden geladen …',
};
type Review = { seed: CaptureInput; message: string };

// Technische Angaben für den Gerätevergleich. Sie verlassen das Gerät nur,
// wenn die Person sie selbst kopiert und weitergibt.
type Line = [label: string, value: string];
type Trace = { info: ScanInfo; photo: string; lookup: string };
const stateLabels: Record<ScannerState, string> = {
  idle: 'Nicht gestartet',
  requesting: 'Zugriff angefragt',
  active: 'Kamera läuft',
  unreadable: 'Kamera läuft, nichts erkannt',
  stopped: 'Ausgeschaltet',
  'activation-required': 'Start durch Antippen nötig',
  'permission-denied': 'Zugriff gesperrt',
  'no-camera': 'Keine Kamera gefunden',
  unavailable: 'Nicht verfügbar',
  unsupported: 'Nicht unterstützt',
  'decode-failure': 'Lesefehler',
  invalid: 'Ungültiger Code',
  detected: 'Code gelesen',
};
const lookupLabels: Record<LookupResult['kind'], string> = {
  found: 'Produkt gefunden',
  unknown: 'Nicht in der Produktdatenbank',
  incomplete: 'Eintrag ohne Produktname',
  cancelled: 'Abgebrochen',
  failed: 'Fehlgeschlagen',
  invalid: 'Ungültiger Code',
};
function report(state: ScannerState, { info, photo, lookup }: Trace): Line[] {
  const yes = (value?: boolean) =>
    value === undefined ? 'Unbekannt' : value ? 'Ja' : 'Nein';
  return [
    ['Browser', navigator.userAgent],
    ['Sichere Verbindung', yes(window.isSecureContext)],
    ['Kamerastatus', stateLabels[state]],
    ['Kamera', info.camera ?? 'Nicht gestartet'],
    ['Rückkameras', info.cameras ? String(info.cameras.length) : 'Unbekannt'],
    ['Auflösung', info.resolution ?? 'Unbekannt'],
    ['Autofokus', yes(info.autofocus)],
    ['Licht verfügbar', yes(info.camera ? !!info.torch : undefined)],
    ['Erkennung', info.engine ?? 'Nicht gestartet'],
    [
      'Geprüfte Bilder',
      info.frames === undefined
        ? '0'
        : info.frames + ' in ' + String(info.seconds).replace('.', ',') + ' s',
    ],
    ['Foto', photo || 'Nicht verwendet'],
    ['Hinweis', info.error ?? 'Keiner'],
    ['Produktabfrage', lookup || 'Nicht ausgeführt'],
  ];
}
// Auch nach einem gelungenen Scan abrufbar, solange die App geöffnet bleibt.
let lastRead: { at: string; lines: Line[] } | undefined;

function Technical({ lines }: { lines: Line[] }) {
  const [copied, setCopied] = useState('');
  const sections: [title: string, lines: Line[]][] = [
    ['Dieser Versuch', lines],
  ];
  if (lastRead)
    sections.push(['Zuletzt gelesener Code · ' + lastRead.at, lastRead.lines]);
  const failed = () =>
    setCopied('Kopieren ist in diesem Browser nicht möglich.');
  return (
    <details className="scan-technical">
      <summary>
        Technische Angaben für das Projektteam
        <Glyph name="down" size={14} />
      </summary>
      <p>
        Hilft uns, Probleme auf einzelnen Handys zu finden. Enthält dein
        Handymodell und den Browser, aber keine Konto- oder Haushaltsdaten.
      </p>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          if (!navigator.clipboard) return failed();
          navigator.clipboard
            .writeText(
              'zäme Scan-Angaben\n' +
                sections
                  .map(
                    ([title, part]) =>
                      title +
                      '\n' +
                      part.map((line) => line.join(': ')).join('\n'),
                  )
                  .join('\n\n'),
            )
            .then(
              () =>
                setCopied(
                  'Kopiert. Füge die Angaben in deine Rückmeldung ein.',
                ),
              failed,
            );
        }}
      >
        Angaben kopieren
      </button>
      {copied && <p role="status">{copied}</p>}
      {sections.map(([title, part]) => (
        <div key={title}>
          <h3>{title}</h3>
          <dl>
            {part.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </details>
  );
}

const cameraKey = 'zaeme-kamera';
function remembered() {
  try {
    return localStorage.getItem(cameraKey) ?? undefined;
  } catch {
    return undefined;
  }
}
function barcodeOnly(barcode: Ean13): Review {
  return {
    seed: { barcode, lookup: { outcome: 'unavailable' } },
    message: 'Barcode erkannt. Ergänze den Produktnamen.',
  };
}
function productReview(
  result: Exclude<LookupResult, { kind: 'invalid' }>,
): Review {
  const { barcode } = result.prefill;
  switch (result.kind) {
    case 'found':
      return {
        seed: {
          barcode,
          lookup: {
            outcome: 'verified',
            name: result.prefill.name,
            description: result.prefill.description,
          },
        },
        message: 'Produkt erkannt. Prüfe den vorgeschlagenen Namen.',
      };
    case 'unknown':
      return {
        seed: { barcode, lookup: { outcome: 'unknown' } },
        message: 'Produkt nicht gefunden. Ergänze den Produktnamen.',
      };
    case 'failed':
      return {
        seed: { barcode, lookup: { outcome: 'unavailable' } },
        message:
          'Produktinformationen konnten nicht geladen werden. ' +
          (result.reason === 'timeout'
            ? 'Die Antwort hat zu lange gedauert. '
            : result.reason === 'rate-limit'
              ? 'Es gab zu viele Anfragen. '
              : '') +
          'Ergänze den Produktnamen.',
      };
    default:
      return barcodeOnly(barcode);
  }
}

export default function ScanPage() {
  const navigate = useNavigate();
  const capture = useCapture();
  const scope = activeScope().signal;
  const video = useRef<HTMLVideoElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const attempt = useRef<AbortController | null>(null);
  const code = useRef<Ean13 | null>(null);
  const [state, setState] = useState<ScannerState>('idle');
  const [review, setReview] = useState<Review>();
  const status = useRef<HTMLParagraphElement>(null);
  // Die Referenz liefert den Stand auch in bereits laufenden Abläufen.
  const latest = useRef<Trace>({ info: {}, photo: '', lookup: '' });
  const [trace, setTrace] = useState(latest.current);
  const [light, setLight] = useState(false);
  const [asked, setAsked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState('');
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [typedError, setTypedError] = useState('');
  function record(change: (old: Trace) => Trace) {
    latest.current = change(latest.current);
    setTrace(latest.current);
  }

  useLayoutEffect(() => {
    const stop = () => attempt.current?.abort();
    const background = () => {
      if (!attempt.current || attempt.current.signal.aborted || scope.aborted)
        return;
      stop();
      if (code.current) setReview(barcodeOnly(code.current));
      else setState('stopped');
    };
    const visibility = () => {
      if (document.hidden) background();
    };
    scope.addEventListener('abort', stop);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('freeze', background);
    window.addEventListener('pagehide', background);
    return () => {
      stop();
      scope.removeEventListener('abort', stop);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('freeze', background);
      window.removeEventListener('pagehide', background);
    };
  }, [scope]);
  useLayoutEffect(() => {
    if (review) status.current?.focus();
  }, [review]);
  // Wer nach einigen Sekunden nichts gelesen hat, erhält die Auswege ungefragt.
  useEffect(() => {
    if (state !== 'unreadable') return;
    const timer = setTimeout(() => setAsked(true), 5000);
    return () => clearTimeout(timer);
  }, [state]);

  async function resolve(barcode: Ean13, controller: AbortController) {
    const valid = () => !scope.aborted && !controller.signal.aborted;
    code.current = barcode;
    const began = performance.now();
    const result = await lookupProduct(barcode, controller.signal);
    if (!valid()) return;
    record((old) => ({
      ...old,
      lookup:
        barcode +
        ' · ' +
        lookupLabels[result.kind] +
        (result.kind === 'failed' ? ' (' + result.reason + ')' : '') +
        ' · ' +
        Math.round(performance.now() - began) +
        ' ms',
    }));
    if (result.kind === 'invalid') {
      setState('invalid');
      return;
    }
    lastRead = {
      at: new Date().toLocaleTimeString('de-CH', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      lines: report('detected', latest.current),
    };
    setReview(productReview(result));
  }
  async function start(deviceId = remembered()) {
    if (
      !video.current ||
      scope.aborted ||
      (attempt.current && !attempt.current.signal.aborted)
    )
      return;
    const controller = new AbortController();
    attempt.current = controller;
    const valid = () => !scope.aborted && !controller.signal.aborted;
    record(() => ({ info: {}, photo: '', lookup: '' }));
    setLight(false);
    setProblem('');
    try {
      const outcome = await startScanner(
        video.current,
        controller.signal,
        (next) => {
          if (valid()) setState(next);
        },
        {
          deviceId,
          onInfo: (next) => {
            if (valid())
              record((old) => ({ ...old, info: { ...old.info, ...next } }));
          },
        },
      );
      if (!valid() || outcome.kind !== 'detected') return;
      // Die Kamera, mit der es geklappt hat, gilt beim nächsten Scan zuerst.
      const used = latest.current.info.cameraId;
      try {
        if (used) localStorage.setItem(cameraKey, used);
      } catch {
        /* Ohne Speicher wählt der Browser die Kamera erneut. */
      }
      await resolve(outcome.barcode, controller);
    } finally {
      if (attempt.current === controller) attempt.current = null;
    }
  }
  function otherCamera() {
    const { cameras = [], cameraId } = trace.info;
    const next =
      cameras[
        (cameras.findIndex((c) => c.id === cameraId) + 1) % cameras.length
      ];
    if (!next) return;
    attempt.current?.abort();
    setAsked(false);
    void start(next.id);
  }
  /** Eigener Versuch ohne Livebild: Foto oder eingetippte Nummer. */
  function replaceAttempt() {
    attempt.current?.abort();
    const controller = new AbortController();
    attempt.current = controller;
    return controller;
  }
  async function photo(file: File) {
    if (scope.aborted) return;
    const controller = replaceAttempt();
    const valid = () => !scope.aborted && !controller.signal.aborted;
    setState('stopped');
    setProblem('');
    setChecking(true);
    const began = performance.now();
    try {
      const { readPhoto } = await import('../barcode/photo');
      const outcome = await readPhoto(file);
      if (!valid()) return;
      record((old) => ({
        ...old,
        photo:
          outcome.note + ' · ' + Math.round(performance.now() - began) + ' ms',
      }));
      if (!outcome.barcode) {
        setProblem(
          'Auf dem Foto wurde kein Barcode erkannt. Fotografiere ihn näher, gerade und ohne Spiegelung. Oder tippe die Nummer ein.',
        );
        return;
      }
      setChecking(false);
      setState('detected');
      await resolve(outcome.barcode, controller);
    } catch {
      if (valid())
        setProblem(
          'Das Foto konnte nicht gelesen werden. Versuche es erneut oder tippe die Nummer ein.',
        );
    } finally {
      setChecking(false);
      if (attempt.current === controller) attempt.current = null;
    }
  }
  async function search() {
    const digits = typed.replace(/[\s-]/g, '');
    const barcode = digits.length === 12 ? '0' + digits : digits;
    if (!/^\d{13}$/.test(barcode)) {
      setTypedError(
        'Nummer: Gib die 13 Ziffern unter dem Barcode ein. Erlaubt sind nur Ziffern.',
      );
      return;
    }
    if (!isEan13(barcode)) {
      setTypedError(
        'Nummer: Mindestens eine Ziffer stimmt nicht. Vergleiche die Eingabe mit der Verpackung.',
      );
      return;
    }
    if (scope.aborted) return;
    const controller = replaceAttempt();
    setTypedError('');
    setProblem('');
    setState('detected');
    try {
      await resolve(barcode, controller);
    } finally {
      if (attempt.current === controller) attempt.current = null;
    }
  }
  function manual() {
    attempt.current?.abort();
    if (scope.aborted) return;
    if (code.current) setReview(barcodeOnly(code.current));
    else void navigate('/capture/manual', { replace: true });
  }
  if (review)
    return (
      <ProductForm
        seed={review.seed}
        review={
          <div>
            <p role="status" ref={status} tabIndex={-1}>
              {review.message}
            </p>
            {review.seed.lookup.outcome === 'verified' && (
              <ProductSource barcode={review.seed.barcode} />
            )}
          </div>
        }
      />
    );

  const { info } = trace;
  const busy = ['requesting', 'active', 'unreadable', 'detected'].includes(
    state,
  );
  const cameraFailed = !busy && state !== 'idle' && state !== 'stopped';
  const scanning = state === 'active' || state === 'unreadable';
  const several = (info.cameras?.length ?? 0) > 1;
  // Eine Kamera ohne Autofokus bildet nahe Barcodes unscharf ab.
  const blurry = scanning && several && info.autofocus === false;
  const searching = state === 'detected';
  const forced = cameraFailed || blurry || !!problem;
  const help = !searching && !checking && (asked || forced);
  return (
    <>
      <h1>Lebensmittel scannen</h1>
      {!searching && (
        <div className="scan-window" hidden={cameraFailed}>
          <video
            ref={video}
            muted
            playsInline
            aria-label="Livebild der Kamera"
          />
          <span className="scan-guide" aria-hidden="true" />
          {scanning && info.torch && (
            <button
              type="button"
              className="scan-light"
              aria-pressed={light}
              onClick={() => {
                void info.torch?.(!light).then(
                  () => setLight(!light),
                  () =>
                    record((old) => ({
                      ...old,
                      info: { ...old.info, torch: undefined },
                    })),
                );
              }}
            >
              <Glyph name="light" size={18} />
              Licht
            </button>
          )}
        </div>
      )}
      <p role="status">{checking ? 'Foto wird geprüft …' : guidance[state]}</p>
      {!busy && !cameraFailed && !checking && (
        <button onClick={() => void start()}>Kamera starten</button>
      )}
      {!searching && !checking && !forced && (
        <button
          type="button"
          className="text-button scan-help-toggle"
          aria-expanded={help}
          aria-controls="scan-help"
          onClick={() => setAsked(!asked)}
        >
          <Glyph name="help" size={18} />
          Scan klappt nicht?
        </button>
      )}
      <input
        ref={picker}
        type="file"
        accept="image/*"
        capture="environment"
        className="scan-photo-input"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void photo(file);
        }}
      />
      {help && (
        <section
          className="scan-help"
          id="scan-help"
          aria-label="Hilfe zum Scan"
        >
          <h2>So klappt es trotzdem</h2>
          {blurry && (
            <p>
              Diese Kamera stellt aus der Nähe nicht scharf. Probiere eine
              andere Kamera aus oder fotografiere den Barcode.
            </p>
          )}
          {problem && <p role="alert">{problem}</p>}
          <button
            type="button"
            className={cameraFailed ? undefined : 'secondary'}
            onClick={() => picker.current?.click()}
          >
            <Glyph name="camera" />
            Barcode fotografieren
          </button>
          <p className="scan-help-note">
            Öffnet die Kamera deines Handys. zäme liest den Barcode aus dem
            Foto.
          </p>
          {typing ? (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void search();
              }}
            >
              <label>
                Nummer unter dem Barcode (13 Ziffern)
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={17}
                  value={typed}
                  aria-invalid={!!typedError}
                  onChange={(e) => {
                    setTyped(e.target.value);
                    setTypedError('');
                  }}
                />
              </label>
              {typedError && <p role="alert">{typedError}</p>}
              <button className="secondary">Produkt suchen</button>
            </form>
          ) : (
            <button
              type="button"
              className="secondary"
              onClick={() => setTyping(true)}
            >
              Nummer eintippen
            </button>
          )}
          {several && state !== 'requesting' && (
            <>
              <button type="button" className="secondary" onClick={otherCamera}>
                Andere Kamera ausprobieren
              </button>
              <p className="scan-help-note">
                Dein Handy hat mehrere Kameras. zäme merkt sich die Kamera, mit
                der der Scan klappt.
              </p>
            </>
          )}
          <Technical lines={report(state, trace)} />
        </section>
      )}
      <button className="secondary" onClick={manual}>
        {searching
          ? 'Suche abbrechen und manuell ergänzen'
          : 'Manuell hinzufügen'}
      </button>
      {cameraFailed && (
        <button className="secondary" onClick={() => void start()}>
          Kamera erneut versuchen
        </button>
      )}
      <button
        className="text-button"
        onClick={() => {
          attempt.current?.abort();
          capture.cancel();
        }}
      >
        Abbrechen
      </button>
    </>
  );
}
