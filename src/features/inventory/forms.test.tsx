import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { ProductForm } from '../capture/ProductForm';
import { Detail } from './Detail';
import { offerUndo, UndoConsume } from './undo';
import * as auth from '../auth/session';
import * as rpc from '../../lib/operations/rpc';
import * as reads from './read';
import { invalidateInventory } from './resource';
import { FlowError } from '../../lib/operations/protocol';

const item: reads.Item = {
  id: '00000000-0000-4000-8000-000000000008',
  household_id: 'haus',
  name: 'Birne',
  quantity: 1,
  unit: 'Stück',
  category: 'Sonstiges',
  barcode: null,
  expiry_date: null,
  date_type: null,
  description: null,
  symbol: null,
  location: null,
  version: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  reserved_quantity: 0,
  own_quantity: 0,
  free_quantity: 1,
  consumable_quantity: 1,
};
const receipt = {
  ok: true,
  code: null,
  id: item.id,
  version: 1,
  retry_after: null,
  invites: null,
  expires_at: null,
  household_name: null,
};
let controller: AbortController;
beforeEach(() => {
  controller = new AbortController();
  const base = auth.activeScope();
  vi.spyOn(auth, 'activeScope').mockReturnValue({
    ...base,
    signal: controller.signal,
    user: 'ich',
    household: 'haus',
    generation: 'neu',
    jwt: 'fixture',
  });
  sessionStorage.clear();
});
afterEach(() => {
  act(() => controller.abort());
  vi.restoreAllMocks();
});
const button = (name: string) => screen.getByRole('button', { name });
it('bindet DATE_ACK an das geprüfte Datum und behält die Eingabe', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const mutation = vi
    .spyOn(rpc, 'mutate')
    .mockRejectedValueOnce(new FlowError('DATE_ACK'))
    .mockResolvedValueOnce(receipt);
  render(
    <MemoryRouter>
      <ProductForm />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Produktname'), {
    target: { value: 'Birne' },
  });
  const date = screen.getByLabelText('Haltbarkeitsdatum (optional)');
  fireEvent.change(date, { target: { value: '2026-04-15' } });
  expect(screen.queryByLabelText('Datumsart')).toBeNull();
  fireEvent.click(button('Zum Vorrat hinzufügen'));
  const ack = await screen.findByRole('checkbox', { name: /15.04.2026/ });
  expect(ack).not.toBeChecked();
  fireEvent.click(ack);
  fireEvent.change(date, { target: { value: '2026-04-16' } });
  expect(screen.queryByRole('checkbox')).toBeNull();
  fireEvent.click(button('Zum Vorrat hinzufügen'));
  await screen.findByText('Weiteres Lebensmittel hinzufügen');
  expect(mutation.mock.calls[1][1]).toMatchObject({
    ack: false,
    fields: { name: 'Birne', expiry_date: '2026-04-16' },
  });
});
it('verlangt bei einer veralteten Bearbeitung zuerst den neuen Stand', async () => {
  const mutation = vi.spyOn(rpc, 'mutate').mockResolvedValue(receipt);
  const form = (i: reads.Item) => (
    <MemoryRouter>
      <ProductForm item={i} />
    </MemoryRouter>
  );
  const ui = render(form(item));
  fireEvent.change(screen.getByLabelText('Produktname'), {
    target: { value: 'Birnen' },
  });
  ui.rerender(form({ ...item, version: 2, location: 'Vorratsschrank' }));
  expect(button('Änderungen speichern')).toBeDisabled();
  expect(mutation).not.toHaveBeenCalled();
  fireEvent.click(button('Aktuellen Stand als Grundlage übernehmen'));
  fireEvent.click(button('Änderungen speichern'));
  await waitFor(() =>
    expect(mutation).toHaveBeenCalledWith('edit_item', {
      h: 'haus',
      g: 'neu',
      id: item.id,
      v: 2,
      ack: false,
      fields: {
        name: 'Birnen',
        unit: 'Stück',
        category: 'Sonstiges',
        quantity: '1',
        barcode: null,
        expiry_date: null,
        date_type: null,
        description: null,
        symbol: null,
        location: 'Vorratsschrank',
      },
    }),
  );
});
it('bindet auch ein Einzelstück an einen separaten bestätigten Vollverbrauch', async () => {
  let row = item;
  vi.spyOn(reads, 'readItem').mockImplementation(async () => row);
  vi.spyOn(reads, 'readOwners').mockResolvedValue({});
  const mutation = vi.spyOn(rpc, 'mutate').mockResolvedValue(receipt);
  // JSDOM bildet das Fokusverhalten des nativen modalen Fensters nicht vollständig ab.
  for (const [method, open] of [
    ['showModal', true],
    ['close', false],
  ] as const) {
    if (typeof HTMLDialogElement.prototype[method] === 'function') continue;
    Object.defineProperty(HTMLDialogElement.prototype, method, {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = open;
      },
    });
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLDialogElement.prototype, method);
    });
  }
  render(
    <MemoryRouter>
      <Detail id={item.id} action="consume" days={3} />
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: '1 Stück verbrauchen' });
  fireEvent.click(button('1 Stück verbrauchen'));
  expect(screen.getByRole('dialog')).toBeVisible();
  fireEvent.click(button('Abbrechen'));
  expect(mutation).not.toHaveBeenCalled();
  fireEvent.click(button('1 Stück verbrauchen'));
  row = {
    ...item,
    version: 2,
    quantity: 2,
    free_quantity: 2,
    consumable_quantity: 2,
  };
  act(invalidateInventory);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(mutation).not.toHaveBeenCalled();
  expect(button('1 Stück verbrauchen')).toBeDisabled();
  fireEvent.click(button('Aktuellen Stand übernehmen'));
  fireEvent.click(button('1 Stück verbrauchen'));
  await waitFor(() =>
    expect(mutation).toHaveBeenCalledWith('consume_item', {
      h: 'haus',
      g: 'neu',
      id: item.id,
      amount: '1',
      unit: 'Stück',
      confirm_full: false,
    }),
  );
});
it('macht einen Teilverbrauch nur bei unverändertem Bestand rückgängig', async () => {
  const before = { ...item, quantity: 3, free_quantity: 3 };
  let row = { ...before, quantity: 2, version: 2 };
  vi.spyOn(reads, 'readItem').mockImplementation(async () => row);
  const mutation = vi.spyOn(rpc, 'mutate').mockResolvedValue(receipt);
  const notice = vi.spyOn(auth, 'announce');
  render(<UndoConsume />);
  const text = '1 Stück Birne verbraucht. Noch 2 Stück im Vorrat.';
  act(() => offerUndo(before, '1', text));
  expect(screen.getByRole('status')).toHaveTextContent(text);
  fireEvent.click(button('Rückgängig'));
  await waitFor(() =>
    expect(mutation).toHaveBeenCalledWith(
      'edit_item',
      expect.objectContaining({
        id: item.id,
        v: 2,
        ack: false,
        fields: expect.objectContaining({ name: 'Birne', quantity: '3' }),
      }),
    ),
  );
  await waitFor(() =>
    expect(notice).toHaveBeenCalledWith(
      'Verbrauch rückgängig gemacht. Wieder 3 Stück Birne im Vorrat.',
      true,
    ),
  );
  expect(screen.queryByRole('button', { name: 'Rückgängig' })).toBeNull();
  mutation.mockClear();
  row = { ...row, quantity: 1, version: 3 };
  act(() => offerUndo(before, '1', text));
  fireEvent.click(button('Rückgängig'));
  await waitFor(() =>
    expect(notice).toHaveBeenCalledWith(
      expect.stringContaining('Der Bestand wurde inzwischen geändert'),
    ),
  );
  expect(mutation).not.toHaveBeenCalled();
});
