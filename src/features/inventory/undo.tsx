import { useState, useSyncExternalStore } from 'react';
import { activeScope, announce } from '../auth/session';
import { FlowError } from '../../lib/operations/protocol';
import { fromMillis, millis, quantity, today } from './domain';
import { inventoryScope, isCurrent, readItem, type Item } from './read';
import { useWrite } from './writes';

type Offer = { item: Item; amount: string; text: string; scope: AbortSignal };
let offer: Offer | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function set(next: Offer | null) {
  clearTimeout(timer);
  offer = next;
  if (next) timer = setTimeout(() => set(null), 20000);
  for (const fn of listeners) fn();
}
/** Bietet nach einem Verbrauch 20 Sekunden lang das Rückgängigmachen an. */
export function offerUndo(item: Item, amount: string, text: string) {
  announce('');
  set({ item, amount, text, scope: activeScope().signal });
}
function fields(item: Item, amount: string) {
  return {
    name: item.name,
    quantity: amount,
    unit: item.unit,
    category: item.category || null,
    location: item.location,
    barcode: item.barcode,
    expiry_date: item.expiry_date,
    date_type: item.date_type,
    description: item.description,
    symbol: item.symbol,
  };
}
export function UndoConsume() {
  const current = useSyncExternalStore(subscribe, () => offer);
  const write = useWrite();
  const [busy, setBusy] = useState(false);
  if (!current || current.scope !== activeScope().signal) return null;
  const { item, amount, text } = current;
  const before = fromMillis(millis(item.quantity));
  const full = millis(amount) === millis(item.quantity);
  // Ein neuer Eintrag mit überschrittenem Datum wird vom Server abgelehnt.
  const possible = !full || !item.expiry_date || item.expiry_date >= today();
  const restored =
    'Verbrauch rückgängig gemacht. Wieder ' +
    quantity(before, item.unit) +
    ' ' +
    item.name +
    ' im Vorrat.';
  const refused = (code: string) =>
    announce('Rückgängig nicht möglich. ' + new FlowError(code).message);
  async function undo() {
    setBusy(true);
    try {
      const s = inventoryScope();
      const context = { h: s.household, g: s.generation };
      if (full) {
        if (write.blocked('create_item')) {
          announce('Rückgängig ist gerade nicht möglich.');
          return;
        }
        set(null);
        await write.submit(
          'create_item',
          { ...context, fields: fields(item, before), ack: true },
          item.name,
          restored,
          () => {},
          refused,
        );
        return;
      }
      const fresh = await readItem(s, item.id);
      if (!isCurrent(s)) return;
      if (
        !fresh ||
        fresh.unit !== item.unit ||
        millis(fresh.quantity) !== millis(item.quantity) - millis(amount) ||
        write.blocked('edit_item', item.id)
      ) {
        set(null);
        announce(
          'Rückgängig nicht möglich. Der Bestand wurde inzwischen geändert. Korrigiere die Menge unter «Bearbeiten».',
        );
        return;
      }
      set(null);
      await write.submit(
        'edit_item',
        {
          ...context,
          id: item.id,
          v: fresh.version,
          fields: fields(fresh, before),
          ack: false,
        },
        item.name,
        restored,
        () => {},
        refused,
      );
    } catch {
      announce(
        'Rückgängig ist fehlgeschlagen. Prüfe die Verbindung und den aktuellen Bestand.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="snackbar">
      <span role="status">{text}</span>
      {possible && (
        <button
          className="undo"
          disabled={busy || !navigator.onLine}
          onClick={() => void undo()}
        >
          Rückgängig
        </button>
      )}
      <button
        className="icon-action"
        onClick={() => set(null)}
        aria-label="Meldung schliessen"
      >
        ×
      </button>
    </div>
  );
}
