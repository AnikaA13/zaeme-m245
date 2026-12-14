import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as auth from '../auth/session';
import * as camera from '../barcode/scanner';
import * as provider from '../barcode/lookup';
import * as photo from '../barcode/photo';
import { isEan13 } from '../barcode/ean';
import ScanPage from './ScanPage';

const code = '0034000470693';
if (!isEan13(code)) throw new Error('Ungültige Test-EAN.');
const detected = { kind: 'detected', barcode: code } as const;
const found = {
  kind: 'found',
  prefill: { barcode: code, name: 'Haferdrink' },
} as const;
let scope: AbortController;
beforeEach(() => {
  scope = new AbortController();
  vi.spyOn(auth, 'activeScope').mockReturnValue({
    ...auth.activeScope(),
    signal: scope.signal,
    user: 'ich',
    household: 'haus',
    generation: 'neu',
    jwt: 'fixture',
  });
});
afterEach(() => vi.restoreAllMocks());
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
const open = () =>
  render(
    <MemoryRouter>
      <ScanPage />
    </MemoryRouter>,
  );
const start = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Kamera starten' }));

it.each(['Sitzungswechsel', 'Unmount'])(
  'verwirft die verspätete Kamerazusage nach %s',
  async (reason) => {
    const late = deferred<camera.ScannerOutcome>();
    const scan = vi.spyOn(camera, 'startScanner').mockReturnValue(late.promise);
    const lookup = vi.spyOn(provider, 'lookupProduct');
    const view = open();
    expect(scan).not.toHaveBeenCalled();
    start();
    if (reason === 'Unmount') view.unmount();
    else act(() => scope.abort());
    expect(scan.mock.calls[0][1].aborted).toBe(true);
    await act(async () => {
      late.resolve(detected);
      await late.promise;
    });
    expect(lookup).not.toHaveBeenCalled();
  },
);
it.each(['Manuell', 'Hintergrund', 'Sitzungswechsel', 'Unmount'])(
  'bricht die Produktabfrage bei %s ab und ignoriert die späte Antwort',
  async (reason) => {
    const late = deferred<provider.LookupResult>();
    vi.spyOn(camera, 'startScanner').mockImplementation(
      async (_video, _signal, notify) => {
        notify('detected');
        return detected;
      },
    );
    const lookup = vi
      .spyOn(provider, 'lookupProduct')
      .mockReturnValue(late.promise);
    const view = open();
    await act(async () => {
      start();
    });
    expect(lookup).toHaveBeenCalledTimes(1);
    if (reason === 'Unmount') view.unmount();
    else if (reason === 'Sitzungswechsel') act(() => scope.abort());
    else if (reason === 'Hintergrund')
      act(() => window.dispatchEvent(new Event('pagehide')));
    else
      fireEvent.click(screen.getByRole('button', { name: /Suche abbrechen/ }));
    expect(lookup.mock.calls[0][1].aborted).toBe(true);
    await act(async () => {
      late.resolve(found);
      await late.promise;
    });
    expect(screen.queryByDisplayValue('Haferdrink')).toBeNull();
    if (reason === 'Manuell' || reason === 'Hintergrund') {
      expect(screen.getByLabelText(/Barcode \(EAN-13\)/)).toHaveValue(code);
      expect(screen.getByLabelText('Produktname')).toHaveValue('');
    }
  },
);
it.each(['incomplete', 'rate-limit'] as const)(
  'zeigt bei %s den editierbaren Originalcode ohne Namensvorschlag',
  async (kind) => {
    vi.spyOn(camera, 'startScanner').mockResolvedValue(detected);
    vi.spyOn(provider, 'lookupProduct').mockResolvedValue(
      kind === 'incomplete'
        ? { kind, prefill: { barcode: detected.barcode } }
        : {
            kind: 'failed',
            reason: kind,
            prefill: { barcode: detected.barcode },
          },
    );
    open();
    start();
    expect(await screen.findByLabelText('Produktname')).toHaveValue('');
    expect(screen.getByLabelText(/Barcode \(EAN-13\)/)).toHaveValue(code);
    expect(screen.getByRole('status')).toHaveTextContent(
      kind === 'incomplete' ? 'Barcode erkannt' : 'zu viele Anfragen',
    );
  },
);
const help = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Scan klappt nicht?' }));
it('hält den Scanbildschirm ruhig und zeigt Auswege erst auf Wunsch', () => {
  open();
  expect(
    screen.getAllByRole('button').map((button) => button.textContent),
  ).toEqual([
    'Kamera starten',
    'Scan klappt nicht?',
    'Manuell hinzufügen',
    'Abbrechen',
  ]);
  help();
  expect(
    screen.getByRole('button', { name: 'Barcode fotografieren' }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Nummer eintippen' }),
  ).toBeVisible();
  expect(screen.queryByRole('button', { name: /Andere Kamera/ })).toBeNull();
});
it('bietet die Auswege nach fünf Sekunden ohne Treffer ungefragt an', async () => {
  vi.useFakeTimers();
  try {
    vi.spyOn(camera, 'startScanner').mockImplementation(
      (_video, _signal, notify, options) => {
        options?.onInfo?.({
          cameraId: 'weit',
          cameras: [
            { id: 'weit', label: 'camera2 2, facing back' },
            { id: 'haupt', label: 'camera2 0, facing back' },
          ],
        });
        notify('unreadable');
        return new Promise(() => {});
      },
    );
    open();
    start();
    expect(screen.queryByRole('button', { name: /fotografieren/ })).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(
      screen.getByRole('button', { name: 'Barcode fotografieren' }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole('button', { name: 'Andere Kamera ausprobieren' }),
    );
    expect(vi.mocked(camera.startScanner).mock.calls[1][3]?.deviceId).toBe(
      'haupt',
    );
  } finally {
    vi.useRealTimers();
  }
});
it('merkt sich die Kamera erst nach einem gelungenen Scan', async () => {
  localStorage.removeItem('zaeme-kamera');
  vi.spyOn(provider, 'lookupProduct').mockResolvedValue(found);
  vi.spyOn(camera, 'startScanner').mockImplementation(
    async (_video, _signal, _notify, options) => {
      options?.onInfo?.({ cameraId: 'haupt' });
      return detected;
    },
  );
  open();
  expect(localStorage.getItem('zaeme-kamera')).toBeNull();
  start();
  expect(await screen.findByLabelText('Produktname')).toHaveValue('Haferdrink');
  expect(localStorage.getItem('zaeme-kamera')).toBe('haupt');
  localStorage.removeItem('zaeme-kamera');
});
it('liest den Barcode aus einem Foto der Handykamera', async () => {
  const scan = vi.spyOn(camera, 'startScanner');
  const lookup = vi.spyOn(provider, 'lookupProduct').mockResolvedValue(found);
  const read = vi
    .spyOn(photo, 'readPhoto')
    .mockResolvedValueOnce({ barcode: null, note: '4000 × 3000' })
    .mockResolvedValueOnce({ barcode: code, note: '4000 × 3000 · ZXing' });
  const view = open();
  help();
  const picker = view.container.querySelector('input[type=file]')!;
  expect(picker).toHaveAttribute('capture', 'environment');
  const choose = () =>
    fireEvent.change(picker, {
      target: { files: [new File(['x'], 'foto.jpg', { type: 'image/jpeg' })] },
    });
  choose();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Auf dem Foto wurde kein Barcode erkannt.',
  );
  expect(lookup).not.toHaveBeenCalled();
  choose();
  expect(await screen.findByLabelText('Produktname')).toHaveValue('Haferdrink');
  expect(read).toHaveBeenCalledTimes(2);
  expect(lookup.mock.calls[0][0]).toBe(code);
  expect(scan).not.toHaveBeenCalled();
});
it('sucht eine eingetippte Nummer und nennt Fehler mit Feld', async () => {
  const scan = vi.spyOn(camera, 'startScanner');
  const lookup = vi.spyOn(provider, 'lookupProduct').mockResolvedValue(found);
  open();
  help();
  fireEvent.click(screen.getByRole('button', { name: 'Nummer eintippen' }));
  const field = screen.getByLabelText('Nummer unter dem Barcode (13 Ziffern)');
  const search = () =>
    fireEvent.click(screen.getByRole('button', { name: 'Produkt suchen' }));
  fireEvent.change(field, { target: { value: '1234' } });
  search();
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Nummer: Gib die 13 Ziffern unter dem Barcode ein.',
  );
  fireEvent.change(field, { target: { value: '0034000470694' } });
  search();
  expect(screen.getByRole('alert')).toHaveTextContent('stimmt nicht');
  expect(lookup).not.toHaveBeenCalled();
  fireEvent.change(field, { target: { value: '0034 0004 70693' } });
  search();
  expect(await screen.findByLabelText('Produktname')).toHaveValue('Haferdrink');
  expect(lookup.mock.calls[0][0]).toBe(code);
  expect(scan).not.toHaveBeenCalled();
});
